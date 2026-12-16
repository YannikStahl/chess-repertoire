// "Punish the mistake" examples as drillable lines.
//
// A trap line is the path to the opponent's mistake plus your punishing moves.
// You drill your moves up to the point where the win is secured (material
// that stays won, or mate); the rest of the engine line is not drilled, so a
// second-best winning move deep in the line isn't marked wrong.
// Each trap position appears once per packet; spaced repetition is keyed by
// position, so a trap that several lines lead to is learned and reviewed once.
import { Chess } from "chess.js";
import { START_FEN, toEpd } from "../../chess-utils.js";

const VAL = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };

function material(chess, side) {
  let s = 0;
  for (const row of chess.board()) for (const p of row) if (p) s += (p.color === side ? 1 : -1) * VAL[p.type];
  return s;
}

export function trapLine(ex, motif) {
  const chess = new Chess(START_FEN);
  try {
    for (const s of ex.line) chess.move(s);
  } catch {
    return null;
  }
  const me = chess.turn();
  const key = toEpd(chess.fen());
  const base = material(chess, me);
  const sol = [];
  const diffs = [];
  let mate = false;
  for (const s of ex.solution) {
    try {
      const m = chess.move(s);
      sol.push(m.san);
      diffs.push(material(chess, me) - base);
      if (chess.isCheckmate()) {
        mate = true;
        break;
      }
    } catch {
      break;
    }
  }
  if (!sol.length) return null;
  let upto = 0; // index in `sol` of your last drilled move
  if (mate) upto = sol.length % 2 === 1 ? sol.length - 1 : sol.length - 2;
  else {
    const want = Math.min(diffs.at(-1), 2);
    if (want > 0) {
      for (let j = 0; j < sol.length; j += 2) {
        if (Math.min(...diffs.slice(j)) >= want) {
          upto = j;
          break;
        }
      }
    }
  }
  return {
    sans: [...ex.line, ...sol.slice(0, upto + 1)],
    trap: { at: ex.line.length, key, mistake: ex.line.at(-1), prompt: ex.prompt, text: ex.text, motif },
  };
}

/** The packet's punish-the-mistake positions as drill lines, one per position. */
export function packetTraps(packet) {
  const seen = new Set();
  const out = [];
  for (const g of packet.punish || []) {
    for (const ex of g.examples) {
      const t = trapLine(ex, g.title);
      if (!t || seen.has(t.trap.key)) continue;
      seen.add(t.trap.key);
      out.push(t);
    }
  }
  return out;
}

/** Index of the line in `lines` sharing the longest move prefix with `sans`. */
export function closestLine(lines, sans) {
  let best = 0;
  let bestLen = -1;
  lines.forEach((l, i) => {
    let k = 0;
    while (k < l.sans.length && k < sans.length && l.sans[k] === sans[k]) k++;
    if (k > bestLen) {
      bestLen = k;
      best = i;
    }
  });
  return best;
}
