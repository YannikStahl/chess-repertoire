// Pure aggregations over the game summaries from /api/chesscom/games.
// A summary is the stored chess.com record (minus move text) plus
//   d    – engine-derived stats (null until analysed), see backend/game-analysis.js derive()
//   prep – where the game left your repertoire, see walkPrep()

export const TIME_CLASSES = ["bullet", "blitz", "rapid", "daily"];
export const PHASES = ["Opening", "Middlegame", "Endgame"];
export const CLOCK_BUCKETS = ["Over 50% of your clock left", "25–50% left", "10–25% left", "Under 10% left"];
export const SPENT_BUCKETS = ["Played quickly (under 1.5% of base time)", "Normal pace", "Long think (over 5% of base time)"];
export const TYPE_LABELS = {
  hung: "Lost material — hung a piece or walked into a tactic",
  missedWin: "Missed a tactic that won material",
  allowedMate: "Walked into a forced mate",
  missedMate: "Missed a forced mate",
  positional: "No immediate tactic — positional or long-term",
};
export const TYPE_SHORT = { hung: "Lost material", missedWin: "Missed tactic", allowedMate: "Allowed mate", missedMate: "Missed mate", positional: "Positional" };
export const MOTIF_LABELS = { hanging: "An undefended or en-prise piece", fork: "A fork", check: "Started with a check" };
export const PIECE_NAMES = { K: "King", Q: "Queen", R: "Rook", B: "Bishop", N: "Knight", P: "Pawn" };
export const HOW_LABELS = {
  checkmated: "Checkmate",
  resigned: "Resignation",
  timeout: "On time",
  abandoned: "Abandoned",
  agreed: "Agreed",
  repetition: "Repetition",
  stalemate: "Stalemate",
  insufficient: "Insufficient material",
  "50move": "50-move rule",
  timevsinsufficient: "Time vs. insufficient material",
  aborted: "Aborted",
};
export const GLYPH = ["", "?!", "?", "??"];

const pts = (g) => (g.result === "win" ? 1 : g.result === "draw" ? 0.5 : 0);
const DAY = 86400;

export function applyFilters(games, f) {
  const now = Date.now() / 1000;
  return games.filter(
    (g) =>
      (f.tclass === "all" || g.tclass === f.tclass) &&
      (f.color === "both" || g.color === f.color) &&
      (!f.days || g.end >= now - f.days * DAY) &&
      (!f.rated || g.rated)
  );
}

export function wdl(games) {
  const n = games.length;
  let w = 0, d = 0, l = 0, sq = 0;
  for (const g of games) {
    if (g.result === "win") w++;
    else if (g.result === "draw") d++;
    else l++;
    sq += pts(g) ** 2;
  }
  const score = n ? (w + d / 2) / n : null;
  // Standard error of the mean score (draws count ½).
  const se = n > 1 ? Math.sqrt(Math.max(0, sq / n - score ** 2) / n) : null;
  return { n, w, d, l, score, se };
}

// Is the score difference between two groups bigger than chance would give?
export function compareScores(a, b) {
  if (a.score == null || b.score == null || a.se == null || b.se == null) return { diff: null, clear: false };
  const diff = b.score - a.score;
  const se = Math.sqrt(a.se ** 2 + b.se ** 2);
  return { diff, se, clear: Math.abs(diff) > 2 * se };
}

function mean(xs) {
  const v = xs.filter((x) => x != null && !Number.isNaN(x));
  return v.length ? { v: v.reduce((a, b) => a + b, 0) / v.length, n: v.length } : { v: null, n: 0 };
}

function share(xs, pred) {
  return xs.length ? { v: xs.filter(pred).length / xs.length, n: xs.length } : { v: null, n: 0 };
}

const wp12 = (g) => g.d?.wpAt?.[12] ?? null;

/** Score by time class × color, for the results table. */
export function resultsByClass(games) {
  const rows = [];
  for (const tc of TIME_CLASSES) {
    const gs = games.filter((g) => g.tclass === tc);
    if (!gs.length) continue;
    const white = wdl(gs.filter((g) => g.color === "white"));
    const black = wdl(gs.filter((g) => g.color === "black"));
    rows.push({ tclass: tc, white, black, cmp: compareScores(white, black) });
  }
  return rows;
}

/**
 * White vs Black, metric by metric — built to separate "my openings are
 * better" from "I play better later in the game".
 */
export function colorComparison(games) {
  const side = (color) => {
    const gs = games.filter((g) => g.color === color);
    const an = gs.filter((g) => g.d);
    const out12 = an.filter((g) => wp12(g) != null);
    const equal = out12.filter((g) => wp12(g) >= 35 && wp12(g) <= 65);
    const winning = an.filter((g) => g.d.hi >= 85);
    return {
      games: gs.length,
      analysed: an.length,
      score: { ...wdl(gs), v: wdl(gs).score },
      wp12: (() => { const m = mean(out12.map(wp12)); return { v: m.v == null ? null : m.v / 100, n: m.n }; })(),
      worse12: share(out12, (g) => wp12(g) < 35),
      eqScore: { v: wdl(equal).score, n: equal.length },
      clk12: mean(an.map((g) => g.d.clk12)),
      acc: mean(an.map((g) => g.d.acc[0])),
      blunders: mean(an.map((g) => g.d.cnt[0][2])),
      mistakes: mean(an.map((g) => g.d.cnt[0][1])),
      timeouts: share(gs, (g) => g.result === "loss" && g.how === "timeout"),
      convert: share(winning, (g) => g.result === "win"),
      oppDiff: mean(gs.map((g) => g.oppRating - g.myRating)),
    };
  };
  const white = side("white");
  const black = side("black");
  return { white, black, verdict: verdict(white, black) };
}

const pc = (x) => `${Math.round(x * 100)}%`;

function verdict(w, b) {
  const lines = [];
  if (w.games < 10 || b.games < 10) return [`Not enough games yet to compare colors (${w.games} as White, ${b.games} as Black).`];
  const cmp = compareScores(w.score, b.score);
  const better = cmp.diff > 0 ? "Black" : "White";
  const [hi, lo] = cmp.diff > 0 ? [b, w] : [w, b];
  const gap = Math.round(Math.abs(cmp.diff) * 100);
  if (!cmp.clear) {
    lines.push(`Your score is ${pc(w.score.v)} as White and ${pc(b.score.v)} as Black. A ${gap}-point gap is within what chance produces over ${w.games} + ${b.games} games, so don't read much into it yet.`);
  } else {
    lines.push(`You score ${gap} points more as ${better}: ${pc(hi.score.v)} vs ${pc(lo.score.v)} (${w.games} White / ${b.games} Black games). That's more than chance.`);
  }
  // Black-minus-White differences in score points; "edge" phrases them.
  const edge = (d) => (Math.abs(d) < 3 ? "about the same" : `${Math.abs(d)} points better as ${d > 0 ? "Black" : "White"}`);
  let open = null;
  let eq = null;
  if (w.wp12.n >= 10 && b.wp12.n >= 10) {
    open = Math.round((b.wp12.v - w.wp12.v) * 100);
    lines.push(`The opening: after move 12 the engine gives you an expected score of ${pc(w.wp12.v)} as White and ${pc(b.wp12.v)} as Black (${edge(open)}).`);
  }
  if (w.eqScore.n >= 10 && b.eqScore.n >= 10) {
    eq = Math.round((b.eqScore.v - w.eqScore.v) * 100);
    lines.push(`The rest of the game: from roughly equal positions at move 12 you score ${pc(w.eqScore.v)} as White and ${pc(b.eqScore.v)} as Black (${edge(eq)}).`);
  }
  if (cmp.clear && open != null && eq != null) {
    const dir = Math.sign(cmp.diff);
    const openHelps = Math.sign(open) === dir && Math.abs(open) >= 3;
    const laterHelps = Math.sign(eq) === dir && Math.abs(eq) >= 5;
    if (openHelps && laterHelps) lines.push(`So both play a part: you come out of the opening better as ${better} and you also play the rest of the game better.`);
    else if (openHelps) lines.push(`So the gap comes mostly from the opening: you get better positions as ${better}.`);
    else if (laterHelps) lines.push(`So it's not the openings: you get similar positions with both colors, but play the rest of the game better as ${better}.`);
    else lines.push("Neither the opening nor equal positions explain the gap well; look at the blunder and clock rows below.");
  }
  if (w.blunders.n >= 10 && b.blunders.n >= 10 && Math.abs(w.blunders.v - b.blunders.v) >= 0.3) {
    const more = w.blunders.v > b.blunders.v ? "White" : "Black";
    lines.push(`You blunder more as ${more}: ${w.blunders.v.toFixed(1)} vs ${b.blunders.v.toFixed(1)} blunders per game (White vs Black).`);
  }
  if (w.clk12.n >= 10 && b.clk12.n >= 10 && Math.abs(w.clk12.v - b.clk12.v) >= 0.05) {
    const slower = w.clk12.v < b.clk12.v ? "White" : "Black";
    lines.push(`You spend more of your clock in the opening as ${slower}: ${pc(w.clk12.v)} vs ${pc(b.clk12.v)} left after move 12 (White vs Black).`);
  }
  return lines;
}

/** How won / lost / drawn games ended. */
export function endings(games) {
  const by = (result) => {
    const gs = games.filter((g) => g.result === result);
    const counts = {};
    for (const g of gs) counts[g.how] = (counts[g.how] || 0) + 1;
    return { n: gs.length, rows: Object.entries(counts).sort((a, b) => b[1] - a[1]).map(([how, n]) => ({ how, n })) };
  };
  return { win: by("win"), loss: by("loss"), draw: by("draw") };
}

/** chess.com opening families for one color, with their variations. */
export function openingTable(games, color) {
  const fam = new Map();
  for (const g of games) {
    if (g.color !== color) continue;
    if (!fam.has(g.family)) fam.set(g.family, { name: g.family, games: [], vars: new Map() });
    const f = fam.get(g.family);
    f.games.push(g);
    if (!f.vars.has(g.opening)) f.vars.set(g.opening, []);
    f.vars.get(g.opening).push(g);
  }
  const row = (name, gs) => ({ name, ...wdl(gs), wp12: mean(gs.map(wp12)), acc: mean(gs.filter((g) => g.d).map((g) => g.d.acc[0])) });
  return [...fam.values()]
    .map((f) => ({
      ...row(f.name, f.games),
      vars: [...f.vars.entries()].map(([n, gs]) => row(n, gs)).sort((a, b) => b.n - a.n),
    }))
    .sort((a, b) => b.n - a.n);
}

/** How games relate to your stored repertoire, for one color. */
export function prepStats(games, color) {
  const gs = games.filter((g) => g.color === color && g.prep);
  const exits = { opp: 0, me: 0, end: 0, none: 0 };
  for (const g of gs) exits[g.prep.by]++;
  const plies = mean(gs.map((g) => g.prep.plies));
  const inBookAt = (ply) => share(gs, (g) => g.prep.plies >= ply);

  const group = (pred, keyOf) => {
    const m = new Map();
    for (const g of gs) {
      if (!pred(g)) continue;
      const k = keyOf(g);
      if (!m.has(k)) m.set(k, { key: k, games: [], line: g.prep.line, played: new Map(), expected: g.prep.expected });
      const e = m.get(k);
      e.games.push(g);
      e.played.set(g.prep.played, (e.played.get(g.prep.played) || 0) + 1);
    }
    return [...m.values()]
      .map((e) => ({ ...e, ...wdl(e.games), wpAfter: mean(e.games.map(wp12)), played: [...e.played.entries()].sort((a, b) => b[1] - a[1]) }))
      .sort((a, b) => b.n - a.n || a.line.length - b.line.length);
  };
  // Gaps: the same position + the same unprepared opponent move.
  const gaps = group((g) => g.prep.by === "opp", (g) => g.prep.epd + "|" + g.prep.played);
  // Deviations: positions where you didn't play your prepared move.
  const deviations = group((g) => g.prep.by === "me", (g) => g.prep.epd);

  const labels = new Map();
  for (const g of gs) for (const c of g.prep.cats || []) {
    if (!labels.has(c)) labels.set(c, []);
    labels.get(c).push(g);
  }
  const byLabel = [...labels.entries()].map(([name, lg]) => ({ name, ...wdl(lg), wp12: mean(lg.map(wp12)) })).sort((a, b) => b.n - a.n);

  return { n: gs.length, exits, plies, inBook5: inBookAt(10), inBook10: inBookAt(20), gaps, deviations, byLabel };
}

/** Where, when and how you go wrong — analysed games only. */
export function mistakeStats(games) {
  const an = games.filter((g) => g.d);
  const sum = (f) => an.reduce((a, g) => a + f(g), 0);
  const perGame = (side) => [0, 1, 2].map((k) => (an.length ? sum((g) => g.d.cnt[side][k]) / an.length : null));

  const phase = PHASES.map((label, p) => {
    const meMoves = sum((g) => g.d.pm[0][p]);
    const oppMoves = sum((g) => g.d.pm[1][p]);
    const meErr = sum((g) => g.d.pe[0][p]);
    const oppErr = sum((g) => g.d.pe[1][p]);
    return { label, moves: meMoves, errors: meErr, rate: meMoves ? (meErr / meMoves) * 100 : null, oppRate: oppMoves ? (oppErr / oppMoves) * 100 : null };
  });

  const errs = an.flatMap((g) => g.d.errs.map((e) => ({ ...e, game: g })));
  const serious = errs.filter((e) => e.j >= 2);

  const bucketRates = (labels, movesKey, errKey) =>
    labels.map((label, b) => {
      const moves = sum((g) => g.d[movesKey][b] || 0);
      const n = serious.filter((e) => e[errKey] === b).length;
      return { label, moves, errors: n, rate: moves ? (n / moves) * 100 : null };
    });

  const count = (xs, keyOf) => {
    const m = new Map();
    for (const x of xs) for (const k of [].concat(keyOf(x) || [])) m.set(k, (m.get(k) || 0) + 1);
    return [...m.entries()].map(([key, n]) => ({ key, n })).sort((a, b) => b.n - a.n);
  };

  const winning = an.filter((g) => g.d.hi >= 85);
  const thrown = winning.filter((g) => g.result !== "win");
  const losing = an.filter((g) => g.d.lo <= 15);
  const timeouts = games.filter((g) => g.result === "loss" && g.how === "timeout");
  const timeoutsAnalysed = timeouts.filter((g) => g.d);

  return {
    analysed: an.length,
    total: games.length,
    perGame: { me: perGame(0), opp: perGame(1) },
    acc: { me: mean(an.map((g) => g.d.acc[0])).v, opp: mean(an.map((g) => g.d.acc[1])).v },
    phase,
    clock: bucketRates(CLOCK_BUCKETS, "ckMoves", "ck"),
    spent: bucketRates(SPENT_BUCKETS, "spMoves", "sp"),
    serious: serious.length,
    types: count(serious, (e) => e.t),
    motifs: count(serious.filter((e) => e.t === "hung" || e.t === "allowedMate"), (e) => e.mo),
    missedMotifs: count(serious.filter((e) => e.t === "missedWin" || e.t === "missedMate"), (e) => e.mo),
    pieces: count(serious, (e) => e.pc),
    failedToPunish: serious.filter((e) => e.ftp).length,
    oppErrors: sum((g) => g.d.oppErrs),
    punished: sum((g) => g.d.punished),
    conversion: { n: winning.length, won: winning.length - thrown.length, thrown: thrown.length, thrownOnTime: thrown.filter((g) => g.how === "timeout").length },
    comebacks: { n: losing.length, saved: losing.filter((g) => g.result !== "loss").length },
    timeouts: { n: timeouts.length, analysed: timeoutsAnalysed.length, notWorse: timeoutsAnalysed.filter((g) => g.d.endWp >= 50).length },
    worst: serious.slice().sort((a, b) => b.l - a.l || b.game.end - a.game.end),
  };
}

export function moveLabel(ply, san) {
  return `${Math.floor(ply / 2) + 1}${ply % 2 ? "…" : "."}${san}`;
}

export function fmtDate(unix) {
  return new Date(unix * 1000).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
}
