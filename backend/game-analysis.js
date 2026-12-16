// Engine analysis of one game, and everything derived from it: move
// judgements (Lichess thresholds), accuracy, game phase, clock context,
// mistake types / tactical motifs, and where the game left your repertoire.
import { Chess } from "chess.js";

export const ANALYSIS_VERSION = 1; // raw engine output format
export const DERIVE_VERSION = 1; // bump when classification logic changes → re-derived from stored evals

const START_FEN = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";
const START_EPD = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq -";
const toEpd = (fen) => fen.split(" ").slice(0, 4).join(" ");
const VAL = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };

// ---------- score encoding ----------
// Evals are stored as one number per position, from White's view: centipawns,
// or ±(MATE − n) for mate in n (±MATE = the side is already checkmated).
const MATE = 100000;
const encode = (cp, mate) => (mate != null ? (mate > 0 ? MATE - mate : mate < 0 ? -MATE - mate : 0) : cp);
export const isMate = (v) => Math.abs(v) >= MATE - 1000;
const mateIn = (v) => (isMate(v) ? Math.sign(v) * (MATE - Math.abs(v)) || Math.sign(v) * 0.5 : 0); // signed; 0 = no mate
const cpOf = (v) => (isMate(v) ? Math.sign(v) * 1000 : Math.max(-1000, Math.min(1000, v)));
export const winChance = (v) => 2 / (1 + Math.exp(-0.00368208 * cpOf(v))) - 1; // [-1, 1], Lichess
export const winPct = (v) => 50 + 50 * winChance(v);

// ---------- replay ----------
function replay(sans) {
  const chess = new Chess(START_FEN);
  const fens = [START_FEN];
  const moves = [];
  for (const san of sans) {
    const m = chess.move(san); // throws on an illegal / unparsable move
    moves.push(m);
    fens.push(chess.fen());
  }
  return { fens, moves, final: chess };
}

function terminalEval(chess) {
  if (chess.isCheckmate()) return chess.turn() === "w" ? -MATE : MATE;
  if (chess.isStalemate() || chess.isInsufficientMaterial()) return 0;
  return null;
}

/**
 * Evaluate every position of a game. `shouldStop()` is polled between
 * positions so a pause takes effect promptly. Returns the raw record that is
 * persisted: { v, nodes, ev[], best[], pv{} } (PVs kept only around errors).
 */
export async function analyzeGame(engine, rec, nodes, shouldStop = () => false) {
  const sans = rec.moves ? rec.moves.split(" ") : [];
  const { fens } = replay(sans);
  await engine.newGame();
  const ev = [];
  const best = [];
  const pvs = [];
  for (let i = 0; i < fens.length; i++) {
    if (shouldStop()) throw new Error("stopped");
    const term = terminalEval(new Chess(fens[i]));
    if (term !== null) {
      ev.push(term);
      best.push(null);
      pvs.push([]);
      continue;
    }
    const r = await engine.analyse(fens[i], nodes);
    const whiteToMove = fens[i].split(" ")[1] === "w";
    const s = whiteToMove ? 1 : -1;
    ev.push(r.mate != null ? encode(null, s * r.mate) : s * r.cp);
    best.push(r.pv[0] || null);
    pvs.push(r.pv.slice(0, 10));
  }
  // Keep PVs only where they're shown: before and after every inaccuracy or worse.
  const pv = {};
  for (let i = 0; i < sans.length; i++) {
    if (judge(ev, i).j >= 1) {
      if (pvs[i].length) pv[i] = pvs[i].join(" ");
      if (pvs[i + 1]?.length) pv[i + 1] = pvs[i + 1].join(" ");
    }
  }
  return { v: ANALYSIS_VERSION, engine: engine.name || null, nodes, ev, best, pv };
}

// ---------- judgements ----------
// Move i is played from position i to i+1. j: 0 ok, 1 inaccuracy, 2 mistake, 3 blunder.
function judge(ev, i) {
  const sign = i % 2 === 0 ? 1 : -1;
  const before = sign * winChance(ev[i]);
  const after = sign * winChance(ev[i + 1]);
  const loss = Math.max(0, before - after);
  let j = loss >= 0.3 ? 3 : loss >= 0.2 ? 2 : loss >= 0.1 ? 1 : 0;
  // Mate-specific upgrades, as in Lichess — but only where the position wasn't
  // already decided, so playing on in a lost (or still crushing) position
  // doesn't inflate the error counts.
  const mB = sign * mateIn(ev[i]);
  const mA = sign * mateIn(ev[i + 1]);
  const missedMate = mB > 0 && !(mA > 0);
  const allowedMate = mA < 0 && !(mB < 0);
  if (missedMate) {
    const cpA = sign * cpOf(ev[i + 1]);
    if (mA < 0) j = 3;
    else if (cpA <= 700) j = Math.max(j, 2);
  }
  if (allowedMate && sign * cpOf(ev[i]) >= -500) j = 3;
  return { j, loss, missedMate, allowedMate };
}

// Lichess game accuracy: volatility-weighted mean and harmonic mean of
// per-move accuracies, averaged. Returns [white, black].
function gameAccuracy(ev) {
  const wps = ev.map(winPct);
  const n = wps.length - 1;
  if (n < 2) return [null, null];
  const win = Math.max(2, Math.min(8, Math.floor(n / 10)));
  const windows = [];
  for (let k = 0; k < win - 2; k++) windows.push(wps.slice(0, win));
  for (let k = 0; k + win <= wps.length; k++) windows.push(wps.slice(k, k + win));
  const weights = windows.map((xs) => {
    const mean = xs.reduce((a, b) => a + b, 0) / xs.length;
    const sd = Math.sqrt(xs.reduce((a, b) => a + (b - mean) ** 2, 0) / xs.length);
    return Math.max(0.5, Math.min(12, sd));
  });
  const per = [[], []]; // [accuracy, weight] per color
  for (let i = 0; i < n; i++) {
    const white = i % 2 === 0;
    const before = white ? wps[i] : 100 - wps[i];
    const after = white ? wps[i + 1] : 100 - wps[i + 1];
    const acc = after >= before ? 100 : Math.max(0, Math.min(100, 103.1668100711649 * Math.exp(-0.04354415386753951 * (before - after)) - 3.166924740191411 + 1));
    per[white ? 0 : 1].push([acc, weights[i] ?? 1]);
  }
  return per.map((xs) => {
    if (!xs.length) return null;
    const wSum = xs.reduce((a, [, w]) => a + w, 0);
    const wMean = xs.reduce((a, [x, w]) => a + x * w, 0) / wSum;
    const hMean = xs.length / xs.reduce((a, [x]) => a + 1 / Math.max(x, 0.01), 0);
    return Math.round(((wMean + hMean) / 2) * 10) / 10;
  });
}

// ---------- board helpers ----------
function balance(chess, color) {
  let s = 0;
  for (const row of chess.board()) for (const sq of row) if (sq) s += sq.color === color ? VAL[sq.type] : -VAL[sq.type];
  return s;
}

function majorsMinors(chess) {
  let n = 0;
  for (const row of chess.board()) for (const sq of row) if (sq && sq.type !== "p" && sq.type !== "k") n++;
  return n;
}

const PHASES = ["opening", "middlegame", "endgame"];
function phaseOf(chess, plyIndex) {
  if (majorsMinors(chess) <= 6) return 2;
  return plyIndex < 20 ? 0 : 1; // first 10 moves each
}

const uciMove = (u) => ({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });

// Material balance for `color` along up to `maxPlies` of a UCI line, sampled
// after every second ply (so both sides had their say). Returns the value at
// the end and the worst sample — a fork that wins the exchange still shows as
// a loss even if the line later grabs a pawn back.
function lineMaterial(fen, uciLine, color, maxPlies = 8) {
  const chess = new Chess(fen);
  const moves = (uciLine || "").split(" ").filter(Boolean);
  const len = Math.min(maxPlies, moves.length) & ~1;
  let end = balance(chess, color);
  let min = end;
  for (let k = 0; k < len; k++) {
    try {
      chess.move(uciMove(moves[k]));
    } catch {
      break;
    }
    if (k % 2 === 1) {
      end = balance(chess, color);
      min = Math.min(min, end);
    }
  }
  return { end, min };
}

// Tactical motif of a single move (the tactic's first move), seen from the
// side that plays it.
function motifs(fen, uci) {
  const out = [];
  if (!uci) return out;
  const chess = new Chess(fen);
  const us = chess.turn();
  const them = us === "w" ? "b" : "w";
  let m;
  try {
    m = chess.move(uciMove(uci));
  } catch {
    return out;
  }
  if (m.captured) {
    const defended = (() => {
      // Defenders of the captured square, from the position before the capture.
      const before = new Chess(fen);
      before.remove(m.from); // the capturer itself doesn't count as blocking
      return before.attackers(m.to, them).length > 0;
    })();
    if (!defended || VAL[m.captured] > VAL[m.piece] + 1) out.push("hanging");
  }
  if (chess.inCheck()) out.push("check");
  // Fork: the moved piece now attacks two or more valuable targets.
  const pv = VAL[m.piece] || 0;
  let targets = 0;
  for (const row of chess.board()) {
    for (const sq of row) {
      if (!sq || sq.color !== them || sq.type === "p") continue;
      if (!chess.attackers(sq.square, us).includes(m.to)) continue;
      const defended = chess.attackers(sq.square, them).length > 0;
      if (sq.type === "k" || VAL[sq.type] > pv || !defended) targets++;
    }
  }
  if (targets >= 2) out.push("fork");
  return out;
}

function sanOf(fen, uci) {
  if (!uci) return null;
  try {
    return new Chess(fen).move(uciMove(uci)).san;
  } catch {
    return null;
  }
}

function pvSans(fen, uciLine, max = 8) {
  const chess = new Chess(fen);
  const out = [];
  for (const u of (uciLine || "").split(" ").filter(Boolean).slice(0, max)) {
    try {
      out.push(chess.move(uciMove(u)).san);
    } catch {
      break;
    }
  }
  return out;
}

const clockBucket = (frac) => (frac == null ? null : frac >= 0.5 ? 0 : frac >= 0.25 ? 1 : frac >= 0.1 ? 2 : 3);
const spentBucket = (frac) => (frac == null ? null : frac < 0.015 ? 0 : frac < 0.05 ? 1 : 2);

/**
 * Per-game summary of the user's play, computed from the stored evals.
 * Cheap enough to recompute whenever DERIVE_VERSION changes.
 */
export function derive(rec, raw) {
  const sans = rec.moves ? rec.moves.split(" ") : [];
  const { fens, moves } = replay(sans);
  const { ev, best, pv } = raw;
  const meW = rec.color === "white";
  const myParity = meW ? 0 : 1;
  const myWp = (i) => Math.round(meW ? winPct(ev[i]) : 100 - winPct(ev[i]));
  const n = sans.length;
  const base10 = rec.base ? rec.base * 10 : null;

  const acc = gameAccuracy(ev);
  const cpLoss = [[0, 0], [0, 0]]; // [me, opp] × [sum, count]
  const cnt = [[0, 0, 0], [0, 0, 0]];
  const pm = [[0, 0, 0], [0, 0, 0]]; // moves per phase
  const pe = [[0, 0, 0], [0, 0, 0]]; // mistakes+blunders per phase
  const ckMoves = [0, 0, 0, 0];
  const spMoves = [0, 0, 0];
  const errs = [];
  let oppErrs = 0;
  let punished = 0;
  let prevJ = 0;

  for (let i = 0; i < n; i++) {
    const mine = i % 2 === myParity;
    const side = mine ? 0 : 1;
    const sign = i % 2 === 0 ? 1 : -1;
    const g = judge(ev, i);
    const before = new Chess(fens[i]);
    const ph = phaseOf(before, i);
    pm[side][ph]++;
    cpLoss[side][0] += Math.max(0, sign * cpOf(ev[i]) - sign * cpOf(ev[i + 1]));
    cpLoss[side][1]++;
    if (g.j) cnt[side][g.j - 1]++;
    if (g.j >= 2) pe[side][ph]++;

    if (!mine) {
      if (g.j >= 2) oppErrs++;
      prevJ = g.j;
      continue;
    }
    if (prevJ >= 2 && g.j < 2) punished++;

    // Clock context: my remaining time before this move and time spent on it.
    const clkBefore = i >= 2 ? rec.clk[i - 2] : base10;
    const clkAfter = rec.clk[i];
    const ck = base10 && clkBefore != null ? clockBucket(clkBefore / base10) : null;
    const spentDs = clkBefore != null && clkAfter != null ? clkBefore + (rec.inc || 0) * 10 - clkAfter : null;
    const sp = base10 && spentDs != null ? spentBucket(Math.max(0, spentDs) / base10) : null;
    if (ck != null) ckMoves[ck]++;
    if (sp != null) spMoves[sp]++;

    if (g.j >= 1) {
      const e = {
        p: i,
        j: g.j,
        ph,
        ck,
        sp,
        pc: moves[i].piece.toUpperCase(),
        l: Math.round(g.loss * 50), // win-% points lost
        san: sans[i],
        bs: sanOf(fens[i], best[i]),
        ftp: prevJ >= 2 ? 1 : 0,
      };
      if (g.j >= 2) {
        const color = meW ? "w" : "b";
        const matBefore = balance(before, color);
        const ref = lineMaterial(fens[i + 1], pv[i + 1], color); // their best reply line
        // A dip that persists (not fully won back by the end) counts at its worst.
        const matAfterRef = ref.end <= matBefore - 1 ? ref.min : ref.end;
        const matBest = lineMaterial(fens[i], pv[i], color).end; // had I played the best line
        // Material the move cost compared with the best line. Whether that's
        // "you gave material away" or "you didn't take what was there" depends
        // on which side of the starting balance the difference lies.
        const cost = matBest - matAfterRef;
        const gaveAway = matBefore - matAfterRef;
        const leftOnBoard = matBest - matBefore;
        if (g.allowedMate) e.t = "allowedMate";
        else if (g.missedMate) e.t = "missedMate";
        else if (cost >= 2) e.t = gaveAway >= leftOnBoard ? "hung" : "missedWin";
        else e.t = "positional";
        if (e.t === "hung" || e.t === "allowedMate") e.mo = motifs(fens[i + 1], best[i + 1]);
        else if (e.t === "missedWin" || e.t === "missedMate") e.mo = motifs(fens[i], best[i]);
        if (e.mo && !e.mo.length) delete e.mo;
      }
      errs.push(e);
    }
    prevJ = g.j;
  }

  const wpAt = {};
  for (const mv of [8, 12, 16, 20]) if (n >= mv * 2) wpAt[mv] = myWp(mv * 2);
  // Share of my clock left after my 12th move (time spent in the opening).
  const my12 = 2 * 11 + myParity;
  const clk12 = base10 && rec.clk[my12] != null ? Math.round((rec.clk[my12] / base10) * 100) / 100 : null;
  // Best / worst moments, skipping the first few moves (engine noise at depth).
  let hi = null;
  let lo = null;
  for (let i = Math.min(6, n); i <= n; i++) {
    const w = myWp(i);
    hi = hi == null ? w : Math.max(hi, w);
    lo = lo == null ? w : Math.min(lo, w);
  }

  return {
    dv: DERIVE_VERSION,
    n,
    acc: meW ? acc : [acc[1], acc[0]],
    acpl: cpLoss.map(([s, c]) => (c ? Math.round(s / c) : null)),
    cnt,
    pm,
    pe,
    ckMoves,
    spMoves,
    wpAt,
    clk12,
    hi,
    lo,
    endWp: myWp(n),
    oppErrs,
    punished,
    errs,
  };
}

/** Everything the game-review board needs for one game. */
export function gameDetail(rec, raw) {
  const sans = rec.moves ? rec.moves.split(" ") : [];
  const { fens } = replay(sans);
  const out = { ...rec, sans, analysed: !!raw };
  if (!raw) return out;
  const meW = rec.color === "white";
  out.wp = raw.ev.map((v) => Math.round((meW ? winPct(v) : 100 - winPct(v)) * 10) / 10);
  out.evalText = raw.ev.map((v) => {
    if (isMate(v)) {
      const m = MATE - Math.abs(v);
      return m === 0 ? "#" : `${v > 0 ? "" : "-"}#${m}`;
    }
    return (v > 0 ? "+" : "") + (v / 100).toFixed(1);
  });
  out.judg = sans.map((_, i) => judge(raw.ev, i).j);
  out.bestSan = raw.best.map((u, i) => sanOf(fens[i], u));
  out.pvSan = {};
  for (const [i, line] of Object.entries(raw.pv || {})) out.pvSan[i] = pvSans(fens[+i], line);
  return out;
}

// ---------- repertoire ----------
// Setup moves still available here, in setup order (cf. setupMoveFromCats in
// frontend/src/chess-utils.js, which picks only the first). For judging real
// games any remaining setup move counts: g6 before Nf6 is still the KID setup.
function setupSans(rep, fen, cats) {
  const setups = rep.setups || {};
  const out = [];
  for (const cat of cats) {
    for (const san of setups[cat] || []) {
      try {
        const s = new Chess(fen).move(san).san;
        if (!out.includes(s)) out.push(s);
      } catch {
        // not legal here (or already played)
      }
    }
  }
  return out;
}

/**
 * Follow a game through the repertoire of the user's color and report where
 * it left prep:
 *   by: "opp"  – opponent played a move your repertoire doesn't cover (a gap)
 *       "me"   – you deviated from your prepared move
 *       "end"  – your prep simply ran out here
 *       "none" – the game ended while still in book
 * Transpositions back into the graph count as staying in book; setups cover
 * any opponent move as long as a setup move is still available.
 */
export function walkPrep(rec, rep) {
  const sans = rec.moves ? rec.moves.split(" ") : [];
  const meW = rec.color === "white";
  const chess = new Chess(START_FEN);
  const cats = new Set(rep.positions[START_EPD]?.categories || []);
  const hasSetups = () => [...cats].some((c) => rep.setups && rep.setups[c]);
  for (let i = 0; i < sans.length; i++) {
    const fen = chess.fen();
    const epd = toEpd(fen);
    const node = rep.positions[epd];
    for (const c of node?.categories || []) cats.add(c);
    const myTurn = (chess.turn() === "w") === meW;
    let made;
    try {
      made = chess.move(sans[i]);
    } catch {
      return { by: "none", plies: i };
    }
    const nextInBook = !!rep.positions[toEpd(chess.fen())];
    const base = { ply: i, plies: i, epd, played: made.san, line: sans.slice(0, i + 1), cats: [...cats] };
    if (myTurn) {
      const mine = (node?.moves || []).filter((m) => m.mine).map((m) => m.san);
      const expected = mine.length ? mine : setupSans(rep, fen, [...cats]);
      if (expected.includes(made.san) || nextInBook) continue;
      return expected.length ? { ...base, by: "me", expected: expected[0] } : { ...base, by: "end" };
    } else {
      const replies = (node?.moves || []).filter((m) => !m.mine).map((m) => m.san);
      if (replies.includes(made.san) || nextInBook) continue;
      if (hasSetups()) continue; // a setup answers anything; checked on our next move
      return replies.length ? { ...base, by: "opp" } : { ...base, by: "end" };
    }
  }
  return { by: "none", plies: sans.length, cats: [...cats] };
}

export { PHASES };
