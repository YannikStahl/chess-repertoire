// Study planner: when to learn and when to repeat which part of the course.
//
// Schedule ("8 looks"): Anand, Mind Master (2019): look at it, leave it a day,
// look again, skip three days, look again; "by the eighth time you've looked at
// it, your brain has already encoded the memory"; then revise a month later,
// again after three more months, and by the end of the year it has "set up camp
// in your brain". Spacing research (Cepeda et al. 2008) agrees on the shape: the
// best gap grows with how long you want to remember. With ~3 opening sessions a
// week the eight looks sit at Anand's milestones; each look lands on your next
// study day.

import { packetTraps, closestLine } from "../course/traps.js";

export const GAPS = [1, 3, 3, 7, 30, 90, 230]; // days from look k to look k+1 (k = 1..7)
export const LOOK_LABELS = ["learn", "+1 day", "+3 days", "~1 week", "~2 weeks", "+1 month", "+3 months", "~1 year"];
export const REFRESH_DAYS = 180; // after the 8th look: a refresher twice a year
export const PASS = 0.8; // a review counts as a look at ≥ 80% correct
export const PART_SIZE = 18; // lines per study part
const LEARN_MIN_PER_LINE = 2;
const LEARN_CONCEPTS_MIN = 15; // overview + tactics + punish, once per packet
const REVIEW_MIN_PER_LINE = 0.5;
const REVIEW_PUZZLES_MIN = 3;
const LEARN_MIN_PER_TRAP = 1; // punish-the-mistake trap lines in the drill
const REVIEW_MIN_PER_TRAP = 0.3;
const MIN_FOR_NEW = 30; // only learn new material on days with ≥ 30 minutes
const LEARN_STRETCH = 15; // a learning session may run this much over the budget ("about an hour")

// ---------- dates (local, "YYYY-MM-DD") ----------
export const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export const parse = (s) => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
export const addDays = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return iso(d); };
export const daysBetween = (a, b) => Math.round((parse(b) - parse(a)) / 86400000);
export const today = () => iso(new Date());
export const weekday = (s) => parse(s).getDay(); // 0 = Sunday

// Default week: Mon, Wed, Sat one hour of openings; other days puzzle rush + games.
export const DEFAULT_WEEK = [0, 60, 0, 60, 0, 0, 60];

// Default packet order: alternate colours, most frequent systems first.
const PRIORITY = ["w-c3d4", "b-nf3nc6", "w-e5", "b-anti", "k-c4", "w-scandi", "k-london", "k-bg5nc3", "k-quiet", "k-fian"];
export function defaultOrder(courses) {
  const keys = [];
  for (const c of ["white", "black"]) for (const p of courses[c]?.packets || []) keys.push(`${c}:${p.id}`);
  const rank = (k) => { const i = PRIORITY.findIndex((p) => k.split(":")[1].startsWith(p)); return i < 0 ? 99 : i; };
  return keys.sort((a, b) => rank(a) - rank(b));
}

/** Split packets into study parts (≤ PART_SIZE lines, never splitting a motif block). */
export function buildUnits(courses, order) {
  const units = [];
  for (const key of order) {
    const [color, id] = key.split(":");
    const packet = courses[color]?.packets.find((p) => p.id === id);
    if (!packet) continue;
    const blocks = [];
    for (const l of packet.lines) {
      const last = blocks.at(-1);
      if (last && last.block === l.block) last.lines.push(l);
      else blocks.push({ block: l.block, lines: [l] });
    }
    // Blocks with a main line come first, so the main lines are learned in the first part.
    blocks.sort((a, b) => b.lines.some((l) => l.main) - a.lines.some((l) => l.main));
    const n = Math.max(1, Math.ceil(packet.lines.length / PART_SIZE));
    const target = Math.ceil(packet.lines.length / n);
    const parts = [[]];
    for (const b of blocks) {
      const cur = parts.at(-1);
      if (cur.length && cur.length + b.lines.length > target && parts.length < n) parts.push([...b.lines]);
      else cur.push(...b.lines);
    }
    // Trap lines (punish the mistake) go to the part holding the line they branch from.
    const traps = parts.map(() => []);
    for (const t of packetTraps(packet)) {
      const home = packet.lines[closestLine(packet.lines, t.sans.slice(0, t.trap.at - 1))];
      const k = Math.max(0, parts.findIndex((ls) => ls.includes(home)));
      traps[k].push(t);
    }
    parts.forEach((ls, k) => {
      const first = k === 0;
      units.push({
        id: `${color}:${id}:${k + 1}`,
        color,
        packet,
        part: k + 1,
        parts: parts.length,
        lines: ls,
        traps: traps[k],
        first,
        title: `${packet.title}${parts.length > 1 ? ` — part ${k + 1}/${parts.length}` : ""}`,
        learnMin: Math.round(ls.length * LEARN_MIN_PER_LINE + traps[k].length * LEARN_MIN_PER_TRAP + (first ? LEARN_CONCEPTS_MIN : 0)),
        reviewMin: Math.round(ls.length * REVIEW_MIN_PER_LINE + traps[k].length * REVIEW_MIN_PER_TRAP + (first ? REVIEW_PUZZLES_MIN : 0)),
      });
    });
  }
  return units;
}

/** Where a unit stands from its recorded sessions. */
export function unitStatus(rec) {
  const attempts = rec?.attempts || [];
  const counted = attempts.filter((a) => a.counted);
  const looks = counted.length;
  const last = counted.at(-1)?.date || null;
  let nextDue = null;
  if (looks > 0) nextDue = addDays(last, looks <= GAPS.length ? GAPS[looks - 1] : REFRESH_DAYS);
  // A failed review after the last counted look comes back the next day.
  const lastTry = attempts.at(-1);
  if (lastTry && !lastTry.counted && (!last || lastTry.date >= last)) nextDue = addDays(lastTry.date, 1);
  return { looks, last, nextDue, lastAcc: attempts.at(-1)?.acc ?? null };
}

/**
 * Simulate the plan from `from` for `horizon` days. Due reviews first (most
 * overdue first), then one new part on days with enough time.
 * Returns study days with tasks, plus projections.
 */
export function simulate({ units, state, week, from, horizon = 400, spent = 0 }) {
  const st = new Map(units.map((u) => [u.id, { ...unitStatus(state.units[u.id]) }]));
  const out = [];
  let allLearned = null;
  let eighth = null;
  const firstLearn = {};
  for (let i = 0; i < horizon; i++) {
    const d = addDays(from, i);
    const cap = week[weekday(d)] || 0;
    if (cap <= 0) continue;
    const tasks = [];
    let used = i === 0 ? spent : 0; // time already spent today
    const busy = () => tasks.length > 0 || used > 0;
    const due = units
      .filter((u) => { const s = st.get(u.id); return s.nextDue && s.nextDue <= d; })
      .sort((a, b) => st.get(a.id).nextDue.localeCompare(st.get(b.id).nextDue) || st.get(a.id).looks - st.get(b.id).looks);
    for (const u of due) {
      const s = st.get(u.id);
      if (used + u.reviewMin > cap && busy()) continue;
      const look = s.looks + 1;
      tasks.push({ kind: look > 8 ? "refresh" : "review", unit: u, look, minutes: u.reviewMin, overdue: daysBetween(s.nextDue, d) });
      used += u.reviewMin;
      s.looks = look;
      s.last = d;
      s.nextDue = addDays(d, look <= GAPS.length ? GAPS[look - 1] : REFRESH_DAYS);
      if (look === 8 && units.every((x) => st.get(x.id).looks >= 8)) eighth = eighth || d;
    }
    if (cap >= MIN_FOR_NEW) {
      const next = units.find((u) => st.get(u.id).looks === 0);
      if (next && used + next.learnMin <= cap + LEARN_STRETCH) {
        tasks.push({ kind: "learn", unit: next, look: 1, minutes: next.learnMin, overdue: 0 });
        used += next.learnMin;
        const s = st.get(next.id);
        s.looks = 1;
        s.last = d;
        s.nextDue = addDays(d, GAPS[0]);
        firstLearn[next.id] = d;
        if (units.every((x) => st.get(x.id).looks > 0)) allLearned = allLearned || d;
      }
    }
    out.push({ date: d, cap, used, tasks });
  }
  // The last part learned reaches its 8th look about a year later (sum of the gaps).
  if (allLearned && !eighth) eighth = addDays(allLearned, GAPS.reduce((a, b) => a + b, 0));
  return { days: out, allLearned, eighth };
}

/** Record a finished session (mutates and returns a copy of the state). */
export function record(state, unitId, { kind, acc, date = today() }) {
  const next = structuredClone(state);
  const rec = (next.units[unitId] ||= { attempts: [] });
  rec.attempts.push({
    id: Math.random().toString(36).slice(2, 10), // sessions from several devices are merged by id
    at: new Date().toISOString(),
    date,
    kind,
    acc: Math.round(acc * 100) / 100,
    counted: kind === "learn" || acc >= PASS,
  });
  return next;
}
