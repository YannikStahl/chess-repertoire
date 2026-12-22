// Sections: the openings inside a packet — the Alapin, the French and the
// Caro-Kann in the c3/d4 packet, say — so you can learn them one at a time.
// The Lines and Drill tabs, the overview and the study plan's parts follow them.
//
// A line belongs to the opening it starts as: its first moves decide its packet
// and its section, and a transposition stays where it started — 1.e4 c5 2.c3 e6
// 3.d4 d5 4.e5 is an Alapin line, though the position is an Advance French, and
// 1.c4 Nf6 2.Nc3 g6 3.e4 d6 4.d4 is an English. Moves that name nothing yet
// (1.d4 Nf6 2.Nf3) are passed over: the next move decides. Lines added in the
// editor are classified the same way; a line no rule catches joins the section
// of the course line it shares the most moves with. Trap lines and the tactics /
// punish examples go with the line they branch from.
import { packetTraps, closestLine } from "./traps.js";

const FIRST = 6; // moves per side the rules look at

function facts(sans) {
  const s = sans.join(" ");
  const at = [new Map(), new Map()];
  sans.slice(0, FIRST * 2).forEach((m, i) => {
    const k = m.replace(/[+#]$/, "");
    if (!at[i % 2].has(k)) at[i % 2].set(k, (i >> 1) + 1);
  });
  return {
    starts: (...ps) => ps.some((p) => s === p || s.startsWith(`${p} `)),
    w: (m) => at[0].get(m) ?? Infinity, // White's move number of m, Infinity if not among the first six
    b: (m) => at[1].get(m) ?? Infinity,
    hasW: (m) => at[0].has(m),
    hasB: (m) => at[1].has(m),
  };
}

const samisch = (l) => l.hasW("e4") && (l.hasW("f3") || l.hasW("f4") || (l.hasW("Be2") && l.hasW("Bg5")));

// The packet a line starts in, per colour: the first rule whose test matches.
// A packet that isn't in the course is skipped (see packetHome).
const kidWithC4 = (l) => l.starts("d4 Nf6 c4", "d4 Nf6 Nf3 g6 c4");
const HOMES = {
  white: [
    { packet: "w-c3d4", test: (l) => l.starts("e4 c5", "e4 e6", "e4 c6") },
    { packet: "w-e5", test: (l) => l.starts("e4 e5") },
    { packet: "w-scandi", test: (l) => l.starts("e4 d5") },
  ],
  black: [
    { packet: "b-nf3nc6", test: (l) => l.starts("e4 c5 Nf3 Nc6") },
    { packet: "b-anti", test: (l) => l.starts("e4 c5") },
    // 1.Nf3 and 1.c4 lines stay Réti and English lines, wherever they go later;
    // so does the Fianchetto King's Indian (g3 before Nc3 or e4).
    { packet: "k-fian", test: (l) => l.starts("Nf3", "c4", "d4 Nf6 Nf3 g6 g3") || (kidWithC4(l) && l.w("g3") < Math.min(l.w("Nc3"), l.w("e4"))) },
    { packet: "k-london", test: (l) => l.starts("d4 Nf6 Bf4", "d4 Nf6 Nf3 g6 Bf4") },
    { packet: "k-bg5nc3", test: (l) => l.starts("d4 Nf6 Bg5", "d4 Nf6 Nc3", "d4 Nf6 Nf3 g6 Bg5", "d4 Nf6 Nf3 g6 Nc3") },
    { packet: "k-quiet", test: (l) => l.starts("d4 Nf6 e3", "d4 Nf6 Nf3 g6 e3", "d4 Nf6 Nf3 g6 c3") },
    { packet: "k-c4", test: kidWithC4 },
  ],
};

/** The packet (id) a line with these moves starts in, among `packetIds`; null when no rule knows it. */
export function packetHome(color, sans, packetIds) {
  const f = facts(sans);
  const r = (HOMES[color] || []).find((h) => h.test(f));
  return r && (!packetIds || packetIds.includes(r.packet)) ? r.packet : null;
}

// Per packet, in study order (the most common opening first). A rule's `systems`
// picks the overview's systems (idea groups) that belong to it.
const RULES = {
  "w-c3d4": [
    { name: "Alapin", note: "2.c3 against the Sicilian — 2…e6 too, though it reaches the Advance French", systems: /^Alapin/, test: (l) => l.starts("e4 c5") },
    { name: "French", note: "the Advance French", systems: /^Advance French/, test: (l) => l.starts("e4 e6") },
    { name: "Caro-Kann", note: "the Advance Caro-Kann, Short system", systems: /Caro/, test: (l) => l.starts("e4 c6") },
  ],
  "w-e5": [
    { name: "Italian", note: "Giuoco Pianissimo with c3 and d3", systems: /Italian/, test: (l) => l.starts("e4 e5 Nf3 Nc6") },
    { name: "Petroff & Philidor", note: "2…Nf6 and 2…d6", systems: /sidelines/, test: () => true },
  ],
  "w-scandi": [
    { name: "2…Qxd5", note: "the queen recapture: 3.Nc3 with tempo", test: (l) => l.starts("e4 d5 exd5 Qxd5") },
    { name: "2…Nf6", note: "the Marshall (3…Nxd5) and the Portuguese (3…Bg4)", test: () => true },
  ],
  "b-nf3nc6": [
    { name: "Accelerated Dragon", note: "3.d4 cxd4 4.Nxd4 g6, the Maróczy Bind (c4) included", systems: /Accelerated Dragon/, test: (l) => l.starts("e4 c5 Nf3 Nc6 d4") },
    { name: "Rossolimo", note: "3.Bb5", systems: /Rossolimo/, test: (l) => l.starts("e4 c5 Nf3 Nc6 Bb5") },
    { name: "3.Bc4", note: "the bishop at f7: …e6 and …d5", systems: /other third moves/, test: (l) => l.starts("e4 c5 Nf3 Nc6 Bc4") },
    { name: "3.Nc3", note: "3…g6: Bb5, Bc4, or d4 into the open lines", systems: /other third moves|open main lines/, test: (l) => l.starts("e4 c5 Nf3 Nc6 Nc3") },
    { name: "3.c3", note: "the Alapin with Nf3 and …Nc6 in: …Nf6, e5 Nd5", systems: /3\.c3/, test: (l) => l.starts("e4 c5 Nf3 Nc6 c3") },
  ],
  "b-anti": [
    { name: "Alapin & 2.d4", note: "2.c3, the Morra, 2.d4 cxd4 3.Qxd4, and 3.Nf3 into the open lines", systems: /Alapin/, test: (l) => l.starts("e4 c5 c3", "e4 c5 d4") },
    { name: "Grand Prix", note: "2.f4, and 2.Nc3 Nc6 3.f4", systems: /Grand Prix/, test: (l) => l.starts("e4 c5 f4", "e4 c5 Nc3 Nc6 f4") },
    { name: "2.Nc3", note: "the Closed Sicilian (g3, Bb5, Bc4 or d3) — and 3.Nf3, also with d4", systems: /Closed/, test: (l) => l.starts("e4 c5 Nc3") },
    { name: "2.Bc4 & rare moves", systems: /Rare/, test: () => true },
  ],
  "k-c4": [
    { name: "Main lines", note: "White plays e4 early: Classical, Be2, h3, Be3, Bd3", systems: /main lines/, test: (l) => l.w("e4") <= 5 && l.w("e4") < l.w("Bg5") && !samisch(l) },
    { name: "Sämisch, Four Pawns, Averbakh", note: "f3, f4, or Be2 + Bg5: …c5 instead of …e5", systems: /Sämisch/, test: (l) => l.w("e4") <= 5 && samisch(l) },
    { name: "Without e4", note: "Bg5, Bf4, e3 and g3 set-ups", systems: /sidelines/, test: () => true },
  ],
  "k-bg5nc3": [
    { name: "Trompowsky & Torre", note: "an early Bg5", systems: /Trompowsky/, test: (l) => l.starts("d4 Nf6 Bg5", "d4 Nf6 Nf3 g6 Bg5") },
    { name: "Barry & Jobava", note: "Nc3 with Bf4", systems: /early Nc3/, test: (l) => l.hasW("Nc3") && l.hasW("Bf4") },
    { name: "Veresov & Blackmar-Diemer", note: "Nc3 with Bg5, or the e4 gambit", systems: /early Nc3/, test: () => true },
  ],
  "k-quiet": [
    { name: "Colle & e3", note: "Colle, Zukertort and Stonewall set-ups — 2.e3 too when c4 follows", systems: /Colle/, test: (l) => l.starts("d4 Nf6 e3", "d4 Nf6 Nf3 g6 e3") },
    { name: "c3 with Bg5 or Bf4", systems: /other/, test: (l) => l.starts("d4 Nf6 Nf3 g6 c3") },
  ],
  "k-fian": [
    { name: "Fianchetto", note: "1.d4 with g3: the Fianchetto King's Indian", test: (l) => l.starts("d4") },
    { name: "Réti (1.Nf3)", note: "every line that starts 1.Nf3: the King's Indian Attack, and 2.c4 or 2.d4", test: (l) => l.starts("Nf3") },
    { name: "English (1.c4)", note: "every line that starts 1.c4", test: (l) => l.starts("c4") },
  ],
};

const slug = (s) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const homeOf = (packet, sans) => packet.lines[closestLine(packet.lines, sans)];

const cache = new WeakMap();

/**
 * The packet's sections in study order: { id, name, note, systems, lines, traps, drill }.
 * [] when the packet isn't split (no rules, or everything lands in one section).
 */
export function packetSections(packet) {
  if (cache.has(packet)) return cache.get(packet);
  const rules = RULES[packet.id] || [];
  let out = [];
  if (rules.length && packet.lines.length) {
    const of = new Map();
    const loose = [];
    for (const l of packet.lines) {
      const f = facts(l.sans);
      const k = rules.findIndex((r) => r.test(f));
      if (k >= 0) of.set(l, k);
      else loose.push(l);
    }
    const placed = packet.lines.filter((l) => of.has(l));
    for (const l of loose) of.set(l, placed.length ? of.get(placed[closestLine(placed, l.sans)]) : 0);
    const secs = rules.map((r) => ({ id: slug(r.name), name: r.name, note: r.note || "", systems: r.systems || null, lines: [], traps: [] }));
    for (const l of packet.lines) secs[of.get(l)].lines.push(l);
    for (const t of packetTraps(packet)) secs[of.get(homeOf(packet, t.sans.slice(0, t.trap.at - 1)))].traps.push(t);
    out = secs.filter((s) => s.lines.length);
    for (const s of out) s.drill = [...s.lines, ...s.traps];
    if (out.length < 2) out = [];
  }
  cache.set(packet, out);
  return out;
}

const lineId = (sans) => sans.join(" ");

/** For drill ordering: line → index of its section (0 when the packet isn't split). */
export function sectionRank(packet) {
  const secs = packetSections(packet);
  const m = new Map();
  secs.forEach((s, k) => s.drill.forEach((l) => m.set(lineId(l.sans), k)));
  return (l) => m.get(lineId(l.sans)) ?? 0;
}

/** For the drill header: line → name of its section (null when the packet isn't split). */
export function sectionNamer(packet) {
  const secs = packetSections(packet);
  const rank = sectionRank(packet);
  return (l) => (secs.length ? secs[rank(l)]?.name || null : null);
}

/** Section id of a position reached by `sans` (an idea or puzzle example). */
export function sectionOfSans(packet, sans) {
  const secs = packetSections(packet);
  if (!secs.length) return null;
  const home = homeOf(packet, sans);
  return secs.find((s) => s.lines.includes(home))?.id || null;
}

/**
 * The overview's systems that belong to the chosen sections (ids). Systems are
 * the packet's idea groups; a section without a pattern, or a choice matching no
 * system, keeps them all.
 */
export function systemsFor(packet, ids, systemNames) {
  if (!ids?.length) return systemNames;
  const pats = packetSections(packet).filter((s) => ids.includes(s.id)).map((s) => s.systems);
  if (!pats.length || pats.some((p) => !p)) return systemNames;
  const keep = systemNames.filter((n) => n && pats.some((p) => p.test(n)));
  return keep.length ? keep : systemNames;
}

/** Tactics / punish groups narrowed to the examples of the chosen sections. */
export function groupsFor(packet, groups, ids) {
  if (!ids?.length || !groups) return groups;
  return groups.map((g) => ({ ...g, examples: g.examples.filter((ex) => ids.includes(sectionOfSans(packet, ex.line))) })).filter((g) => g.examples.length);
}
