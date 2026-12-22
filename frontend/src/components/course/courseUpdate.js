// "Course follows the repertoire": bring the course packets in line with
// edits made in the editor.
//
// The course and the repertoire are compared by end positions (leaves):
//  - a course line whose moves are all still stored and that still ends on a
//    leaf is kept, with its notes;
//  - a line you extended in the editor becomes the longer line(s) (no notes yet);
//  - a line with a move you removed or changed is dropped;
//  - every new leaf gets a line, placed in the packet its first moves start
//    (sections.js), next to the line there it shares the most moves with — or,
//    when no rule knows the start, wherever it shares the most moves;
//  - tactics / trap puzzles reached through one of your moves that the
//    repertoire no longer plays are dropped.
import { Chess } from "chess.js";
import { START_EPD, START_FEN, toEpd, enumerateLines } from "../../chess-utils.js";
import { packetHome } from "./sections.js";

const edge = (rep, epd, san) => rep.positions[epd]?.moves.find((m) => m.san === san);
const common = (a, b) => {
  let k = 0;
  while (k < a.length && k < b.length && a[k] === b[k]) k++;
  return k;
};

function walk(rep, sans) {
  let epd = START_EPD;
  for (const s of sans) {
    const m = edge(rep, epd, s);
    if (!m) return null;
    epd = m.target;
  }
  return epd;
}

// A puzzle is stale when its path plays one of your moves where the repertoire
// now stores a different move of yours.
function puzzleStale(rep, color, line) {
  const chess = new Chess(START_FEN);
  const mineTurn = color === "white" ? "w" : "b";
  for (const s of line.slice(0, -1)) {
    const epd = toEpd(chess.fen());
    if (chess.turn() === mineTurn) {
      const mine = (rep.positions[epd]?.moves || []).filter((m) => m.mine);
      if (mine.length && !mine.some((m) => m.san === s)) return true;
    }
    try {
      chess.move(s);
    } catch {
      return true;
    }
  }
  return false;
}

export function planCourseUpdate(course, rep, color) {
  const summary = { kept: 0, added: [], extended: [], removed: [], puzzles: 0 };
  if (!course?.packets?.length || !rep?.positions) return { course, summary, changed: false };
  const repLines = enumerateLines(rep, START_EPD, color, 100000);
  const leaves = new Map();
  for (const l of repLines) {
    const leaf = l.at(-1).target;
    if (!leaves.has(leaf)) leaves.set(leaf, l.map((m) => m.san));
  }

  const covered = new Set();
  const gone = []; // [{ pi, sans, block }] removed lines, to place their replacements
  const packets = course.packets.map((p, pi) => {
    const lines = [];
    for (const l of p.lines) {
      const end = walk(rep, l.sans);
      if (!end) {
        summary.removed.push(l.sans);
        gone.push({ pi, sans: l.sans, block: l.block, after: lines.length - 1 });
        continue;
      }
      if (leaves.has(end)) {
        lines.push(l);
        covered.add(end);
        summary.kept++;
        continue;
      }
      const conts = enumerateLines(rep, end, color, 500);
      if (!conts.length) {
        lines.push(l);
        covered.add(end);
        summary.kept++;
        continue;
      }
      for (const c of conts) {
        // Every move order the course had keeps its own (extended) line.
        covered.add(c.at(-1).target);
        const sans = [...l.sans, ...c.map((m) => m.san)];
        lines.push({ sans, block: l.block, end: null, edited: true });
        summary.extended.push(sans);
      }
    }
    return { ...p, lines };
  });

  const ids = packets.map((p) => p.id);
  for (const [leaf, sans] of leaves) {
    if (covered.has(leaf)) continue;
    covered.add(leaf);
    const home = packetHome(color, sans, ids);
    const inHome = (pi) => !home || packets[pi].id === home;
    let best = { len: -1, pi: home ? ids.indexOf(home) : 0, idx: -1, block: null };
    packets.forEach((p, pi) =>
      inHome(pi) && p.lines.forEach((l, idx) => {
        const k = common(l.sans, sans);
        if (k > best.len) best = { len: k, pi, idx, block: l.block };
      }),
    );
    for (const g of gone) {
      if (!inHome(g.pi)) continue;
      const k = common(g.sans, sans);
      if (k > best.len) best = { len: k, pi: g.pi, idx: Math.min(g.after, packets[g.pi].lines.length - 1), block: g.block };
    }
    packets[best.pi].lines.splice(best.idx + 1, 0, { sans, block: best.block, end: null, edited: true });
    summary.added.push(sans);
  }

  for (const p of packets) {
    for (const key of ["tactics", "punish"]) {
      if (!p[key]) continue;
      p[key] = p[key]
        .map((g) => {
          const examples = g.examples.filter((ex) => !puzzleStale(rep, color, ex.line));
          summary.puzzles += g.examples.length - examples.length;
          return { ...g, examples };
        })
        .filter((g) => g.examples.length);
    }
  }

  const changed = summary.added.length + summary.extended.length + summary.removed.length + summary.puzzles > 0;
  return { course: changed ? { ...course, packets, updated: new Date().toISOString() } : course, summary, changed };
}

export function describeUpdate(s) {
  const parts = [];
  if (s.added.length) parts.push(`${s.added.length} new ${s.added.length === 1 ? "line" : "lines"}`);
  if (s.extended.length) parts.push(`${s.extended.length} extended`);
  if (s.removed.length) parts.push(`${s.removed.length} removed`);
  if (s.puzzles) parts.push(`${s.puzzles} outdated ${s.puzzles === 1 ? "puzzle" : "puzzles"} dropped`);
  return parts.join(", ");
}
