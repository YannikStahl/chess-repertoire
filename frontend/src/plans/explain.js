// A short, plain-language explanation of a move: what it does in the position.
// Rule-based (no engine): castling, captures and recaptures, development and
// the central squares a piece eyes, space-gaining and supporting pawn moves,
// pawn breaks, gaining time by attacking a piece, taking a square away from a
// piece, checks, attacks and pins.
import { Chess } from "chess.js";

const NAME = { p: "pawn", n: "knight", b: "bishop", r: "rook", q: "queen", k: "king" };
const VAL = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 100 };
const FILES = "abcdefgh";
const ALL = [];
for (const f of FILES) for (let r = 1; r <= 8; r++) ALL.push(f + r);
const CENTRE = ["d4", "e4", "d5", "e5"];
const HOME = { w: { n: ["b1", "g1"], b: ["c1", "f1"] }, b: { n: ["b8", "g8"], b: ["c8", "f8"] } };
const list = (xs) => (xs.length <= 1 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs.at(-1)}`);
const other = (c) => (c === "w" ? "b" : "w");

// Squares the piece on `from` attacks in position `ch`.
const targetsOf = (ch, from, color) => ALL.filter((s) => s !== from && ch.attackers(s, color).includes(from));

function pinOf(ch, sq, color) {
  const p = ch.get(sq);
  if (!p || !["b", "r", "q"].includes(p.type)) return null;
  const dirs = [];
  if (p.type !== "r") dirs.push([1, 1], [1, -1], [-1, 1], [-1, -1]);
  if (p.type !== "b") dirs.push([1, 0], [-1, 0], [0, 1], [0, -1]);
  for (const [df, dr] of dirs) {
    let f = FILES.indexOf(sq[0]) + df;
    let r = +sq[1] + dr;
    let first = null;
    while (f >= 0 && f < 8 && r >= 1 && r <= 8) {
      const s = FILES[f] + r;
      const q = ch.get(s);
      if (q) {
        if (q.color === color) break;
        if (!first) first = { s, q };
        else {
          if ((q.type === "k" || (q.type === "q" && first.q.type !== "q")) && first.q.type !== "k" && first.q.type !== "p") return { pinned: first, behind: q.type };
          break;
        }
      }
      f += df;
      r += dr;
    }
  }
  return null;
}

/**
 * Explain `san` played in `fenBefore`. `prev` = the move before it ({ to, captured })
 * to recognise recaptures. Returns a sentence, or "" if the move can't be played.
 */
export function explainMove(fenBefore, san, prev = null) {
  const before = new Chess(fenBefore);
  const side = before.turn();
  const opp = other(side);
  let m;
  const ch = new Chess(fenBefore);
  try {
    m = ch.move(san);
  } catch {
    return "";
  }
  const parts = [];
  const extras = [];
  const piece = NAME[m.piece];

  // ---- what kind of move ----
  if (m.flags.includes("k")) parts.push("castles short: the king is safe and the rook joins the game");
  else if (m.flags.includes("q")) parts.push("castles long: the king goes to the queenside and the rook straight to the centre");
  else if (m.promotion) parts.push(`promotes to a ${NAME[m.promotion]}`);
  else if (m.captured) {
    const cap = NAME[m.captured];
    if (prev && prev.captured && prev.to === m.to) parts.push(`recaptures on ${m.to}`);
    else if (VAL[m.captured] > VAL[m.piece]) parts.push(`takes the ${cap} on ${m.to}`);
    else if (before.attackers(m.to, opp).length === 0) parts.push(`takes the undefended ${cap} on ${m.to}`);
    else if (VAL[m.captured] === VAL[m.piece] && m.piece !== "p") parts.push(`trades ${piece}s on ${m.to}`);
    else if (m.piece === "p") parts.push(`takes on ${m.to}${CENTRE.includes(m.to) || ["c4", "c5", "f4", "f5"].includes(m.to) ? ", opening the position" : ""}`);
    else parts.push(`takes on ${m.to}`);
  } else if (m.piece === "p") {
    const fwd = side === "w" ? 1 : -1;
    const covers = targetsOf(ch, m.to, side);
    const hits = covers.map((s) => ({ s, q: ch.get(s) })).filter((x) => x.q && x.q.color === opp);
    const pieceHit = hits.find((x) => x.q.type !== "p");
    const pawnHit = hits.find((x) => x.q.type === "p");
    const fianchetto = (side === "w" && ["g3", "b3"].includes(m.to) && ch.get(m.to === "g3" ? "f1" : "c1")?.type === "b") || (side === "b" && ["g6", "b6"].includes(m.to) && ch.get(m.to === "g6" ? "f8" : "c8")?.type === "b");
    const ahead = ch.get(m.to[0] + (+m.to[1] + fwd));
    const locked = ahead && ahead.type === "p" && ahead.color === opp;
    // a square this pawn now covers that one of our pawns can advance to (in one move)
    const prepares = covers.filter((sq) => {
      if (ch.get(sq)) return false;
      for (const k of [1, 2]) {
        const from = sq[0] + (+sq[1] - k * fwd);
        const q = ch.get(from);
        if (q && q.type === "p" && q.color === side && (k === 1 || (side === "w" ? from[1] === "2" : from[1] === "7")) && (k === 1 || !ch.get(sq[0] + (+sq[1] - fwd)))) return true;
        if (q) return false;
      }
      return false;
    });
    prepares.sort((a, b) => CENTRE.includes(b) - CENTRE.includes(a));
    const centre = covers.filter((sq) => CENTRE.includes(sq));
    const supports = covers.filter((sq) => ch.get(sq)?.color === side && ch.get(sq).type === "p");
    const flank = "abgh".includes(m.to[0]);
    // squares it newly takes from an enemy knight or bishop (the usual point of a3 / h3 / …h6)
    let jump = null;
    if (flank) {
      const fresh = covers.filter((sq) => !before.attackers(sq, side).some((a) => before.get(a)?.type === "p"));
      try {
        jump = new Chess(fenBefore.replace(/ [wb] /, ` ${opp} `).replace(/ [a-h][36] /, " - ")).moves({ verbose: true }).find((x) => (x.piece === "n" || x.piece === "b") && fresh.includes(x.to));
      } catch {}
    }
    if (pieceHit) parts.push(`attacks the ${NAME[pieceHit.q.type]} on ${pieceHit.s} — it has to move, you gain time`);
    else if (pawnHit) parts.push(CENTRE.includes(pawnHit.s) ? `strikes at ${pawnHit.s}, challenging the centre` : `strikes at ${pawnHit.s} (a pawn break)`);
    else if (fianchetto) parts.push(`prepares the fianchetto: the bishop goes to ${side === "w" ? (m.to === "g3" ? "g2" : "b2") : m.to === "g6" ? "g7" : "b7"}`);
    else if (locked) parts.push("de".includes(m.to[0]) ? "gains space and locks the centre" : `gains space and fixes the pawns on the ${"abc".includes(m.to[0]) ? "queenside" : "kingside"}`);
    else if (m.flags.includes("b") && "de".includes(m.to[0])) parts.push("takes space in the centre");
    else if (jump) parts.push(`takes ${jump.to} away from the ${NAME[jump.piece]} (no ${opp === "b" ? "…" : ""}${jump.san})`);
    else if (supports.length) parts.push(`supports the pawn on ${supports[0]}`);
    else if (m.flags.includes("b") && centre.length) parts.push(`grabs space and fights for ${list(centre)}`);
    else if (prepares.length) parts.push(`prepares ${side === "w" ? "" : "…"}${prepares[0]}`);
    else if (centre.length) parts.push(`fights for ${list(centre)}`);
    else if ("de".includes(m.to[0])) parts.push("claims central space");
    else parts.push(`gains space on the ${"abc".includes(m.to[0]) ? "queenside" : "fgh".includes(m.to[0]) ? "kingside" : "centre"}`);
  } else if ((m.piece === "n" || m.piece === "b") && HOME[side][m.piece].includes(m.from)) {
    const diag = m.piece === "b" && ["g2", "b2", "g7", "b7"].includes(m.to);
    parts.push(diag ? "fianchettoes the bishop: it rakes the long diagonal" : `develops the ${piece}`);
    const centre = targetsOf(ch, m.to, side).filter((s) => CENTRE.includes(s));
    if (centre.length && !diag) extras.push(`eyeing ${list(centre)}`);
  } else if (m.piece === "r") {
    const file = m.to[0];
    const pawns = (c) => ALL.filter((s) => s[0] === file).some((s) => ch.get(s)?.type === "p" && ch.get(s)?.color === c);
    if (!pawns(side)) parts.push(pawns(opp) ? `puts the rook on the half-open ${file}-file` : `takes the open ${file}-file`);
    else parts.push(`brings the rook to ${m.to}`);
  } else if (m.piece === "q") parts.push(`brings the queen to ${m.to}`);
  else if (m.piece === "k") parts.push(`king to ${m.to}`);
  else {
    const attacked = before.attackers(m.from, opp).some((a) => VAL[before.get(a).type] < VAL[m.piece] || before.attackers(m.from, side).length === 0);
    const back = side === "w" ? +m.to[1] < +m.from[1] : +m.to[1] > +m.from[1];
    parts.push(attacked ? `moves the attacked ${piece} to ${m.to}` : back ? `reroutes the ${piece} via ${m.to}` : `${piece} to ${m.to}`);
  }
  // a piece that stood in front of its own pawn frees it (…Nd7 / …Ne8 → …f5, Ne1 → f4)
  const notForward = side === "w" ? +m.to[1] <= +m.from[1] : +m.to[1] >= +m.from[1];
  if (m.piece !== "p" && !m.captured && notForward && !m.flags.includes("k") && !m.flags.includes("q")) {
    const fwd = side === "w" ? 1 : -1;
    const behind = ch.get(m.from[0] + (+m.from[1] - fwd));
    if (behind && behind.type === "p" && behind.color === side && "cdef".includes(m.from[0])) {
      const two = m.from[0] + (+m.from[1] + fwd);
      extras.push(`making way for ${side === "w" ? "" : "…"}${!ch.get(two) && (side === "w" ? m.from[1] === "3" : m.from[1] === "6") ? two : m.from}`);
    }
  }
  // what a queen, rook or bishop now presses on
  if (["q", "r", "b"].includes(m.piece) && !m.captured) {
    const press = targetsOf(ch, m.to, side).filter((sq) => ch.get(sq)?.color === opp && ch.get(sq).type !== "k" && !before.attackers(sq, side).includes(m.from));
    if (press.length && !parts[0].includes("pinning")) extras.push(`pressing on ${list(press.slice(0, 2))}`);
  }

  // ---- what it does now ----
  if (ch.inCheck()) extras.push("with check");
  const pin = pinOf(ch, m.to, side);
  if (pin) extras.push(`pinning the ${NAME[pin.pinned.q.type]} on ${pin.pinned.s} to the ${NAME[pin.behind]}`);
  else if (!parts[0].startsWith("attacks")) {
    const hits = targetsOf(ch, m.to, side)
      .map((s) => ({ s, q: ch.get(s) }))
      .filter((x) => x.q && x.q.color === opp && x.q.type !== "k" && (VAL[x.q.type] > VAL[m.piece] || ch.attackers(x.s, opp).length === 0) && x.q.type !== "p")
      .filter((x) => !before.attackers(x.s, side).includes(m.from));
    if (hits.length) extras.push(`hitting the ${NAME[hits[0].q.type]} on ${hits[0].s}`);
  }
  // clearing the way to castle
  const rights = fenBefore.split(" ")[2];
  const ks = side === "w" ? ["f1", "g1"] : ["f8", "g8"];
  const canK = side === "w" ? rights.includes("K") : rights.includes("k");
  if (canK && ks.includes(m.from) && ks.every((s) => !ch.get(s)) && !m.flags.includes("k")) extras.push("clearing the way to castle");

  const text = [parts.join(" "), ...extras.slice(0, 2)].join(", ");
  return text ? text[0].toUpperCase() + text.slice(1) + "." : "";
}

/** Explanations for every move of a line (array of SAN from the start). */
export function explainLine(sans) {
  const ch = new Chess();
  let prev = null;
  return sans.map((s) => {
    const fen = ch.fen();
    const text = explainMove(fen, s, prev);
    try {
      const m = ch.move(s);
      prev = { to: m.to, captured: m.captured };
    } catch {}
    return text;
  });
}
