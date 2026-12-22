// Study planner: when to learn and when to repeat which part of the course.
//
// Schedule ("8 looks"): Anand, Mind Master (2019): look at it, leave it a day,
// look again, skip three days, look again; "by the eighth time you've looked at
// it, your brain has already encoded the memory"; then revise a month later,
// again after three more months, and by the end of the year it has "set up camp
// in your brain". Spacing research (Cepeda et al. 2008) agrees on the shape: the
// best gap grows with how long you want to remember. With ~3 lessons a week the
// eight looks sit at Anand's milestones; each look lands in your next lesson
// after its gap.

import { packetTraps, closestLine } from "../course/traps.js";
import { packetSections } from "../course/sections.js";

export const GAPS = [1, 3, 3, 7, 30, 90, 230]; // days from look k to look k+1 (k = 1..7)
export const LOOK_LABELS = ["learn", "+1 day", "+3 days", "~1 week", "~2 weeks", "+1 month", "+3 months", "~1 year"];
export const REFRESH_DAYS = 180; // after the 8th look: a refresher twice a year
export const PASS = 0.8; // a review counts as a look at ≥ 80% correct
export const PART_SIZE = 18; // lines per study part
const MERGE_MAX = PART_SIZE + 3; // a part may run this long rather than split a section or leave a tiny one alone
const LEARN_MIN_PER_LINE = 2;
const LEARN_CONCEPTS_MIN = 15; // overview + tactics + punish, once per packet
const LEARN_SECTION_CONCEPTS_MIN = 8; // a later part: the ideas of its own sections
const REVIEW_MIN_PER_LINE = 0.5;
const REVIEW_PUZZLES_MIN = 3;
const LEARN_MIN_PER_TRAP = 1; // punish-the-mistake trap lines in the drill
const REVIEW_MIN_PER_TRAP = 0.3;
const MIN_FOR_NEW = 30; // only learn new material in lessons of ≥ 30 minutes
const LEARN_STRETCH = 15; // a learning session may run this much over the budget ("about an hour")

// ---------- dates (local, "YYYY-MM-DD") ----------
export const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export const parse = (s) => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
export const addDays = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return iso(d); };
export const daysBetween = (a, b) => Math.round((parse(b) - parse(a)) / 86400000);
export const today = () => iso(new Date());
export const weekday = (s) => parse(s).getDay(); // 0 = Sunday

// Default: three lessons a week of about an hour, on whichever days suit you.
export const DEFAULT_SETTINGS = { lessons: 3, minutes: 60 };
export const LESSON_CHOICES = [1, 2, 3, 4, 5, 6, 7];
export const MINUTE_CHOICES = [20, 30, 45, 60, 75, 90, 120];

// Default packet order: alternate colours, most frequent systems first.
const PRIORITY = ["w-c3d4", "b-nf3nc6", "w-e5", "b-anti", "k-c4", "w-scandi", "k-london", "k-bg5nc3", "k-quiet", "k-fian"];
export function defaultOrder(courses) {
  const keys = [];
  for (const c of ["white", "black"]) for (const p of courses[c]?.packets || []) keys.push(`${c}:${p.id}`);
  const rank = (k) => { const i = PRIORITY.findIndex((p) => k.split(":")[1].startsWith(p)); return i < 0 ? 99 : i; };
  return keys.sort((a, b) => rank(a) - rank(b));
}

// Lines of one group as study chunks (≤ PART_SIZE lines, never splitting a motif
// block); blocks with a main line come first, so the main lines are learned first.
function chunksOf(lines) {
  const blocks = [];
  for (const l of lines) {
    const last = blocks.at(-1);
    if (last && last.block === l.block) last.lines.push(l);
    else blocks.push({ block: l.block, lines: [l] });
  }
  blocks.sort((a, b) => b.lines.some((l) => l.main) - a.lines.some((l) => l.main));
  const n = lines.length <= MERGE_MAX ? 1 : Math.ceil(lines.length / PART_SIZE);
  const target = Math.ceil(lines.length / n);
  const parts = [[]];
  for (const b of blocks) {
    const cur = parts.at(-1);
    if (cur.length && cur.length + b.lines.length > target && parts.length < n) parts.push([...b.lines]);
    else cur.push(...b.lines);
  }
  return parts;
}

/**
 * Split packets into study parts. A packet with sections (the French, the
 * Caro-Kann, …) is learned section by section: small neighbouring sections share
 * a part (up to MERGE_MAX lines), a big one is split by motif blocks.
 */
export function buildUnits(courses, order) {
  const units = [];
  for (const key of order) {
    const [color, id] = key.split(":");
    const packet = courses[color]?.packets.find((p) => p.id === id);
    if (!packet) continue;
    const secs = packetSections(packet);
    const groups = secs.length ? secs : [{ id: null, name: null, lines: packet.lines }];
    const parts = []; // { lines, names, ids, whole }
    for (const g of groups) {
      const chunks = chunksOf(g.lines);
      chunks.forEach((ls, j) => {
        const name = g.name && (chunks.length > 1 ? `${g.name} ${j + 1}/${chunks.length}` : g.name);
        const cur = parts.at(-1);
        if (chunks.length === 1 && cur?.whole && cur.lines.length + ls.length <= MERGE_MAX) {
          cur.lines.push(...ls);
          cur.names.push(name);
          cur.ids.push(g.id);
        } else parts.push({ lines: [...ls], names: name ? [name] : [], ids: g.id ? [g.id] : [], whole: chunks.length === 1 });
      });
    }
    // Trap lines (punish the mistake) go to the part holding the line they branch from.
    const traps = parts.map(() => []);
    for (const t of packetTraps(packet)) {
      const home = packet.lines[closestLine(packet.lines, t.sans.slice(0, t.trap.at - 1))];
      const k = Math.max(0, parts.findIndex((p) => p.lines.includes(home)));
      traps[k].push(t);
    }
    parts.forEach((p, k) => {
      const first = k === 0;
      const split = parts.length > 1;
      const label = split ? p.names.join(" · ") || null : null;
      // The overview, tactics and punish: once per packet, and again for a later part with its own sections.
      const concepts = first || (split && p.ids.length > 0);
      units.push({
        id: `${color}:${id}:${k + 1}`,
        color,
        packet,
        part: k + 1,
        parts: parts.length,
        lines: p.lines,
        traps: traps[k],
        first,
        concepts,
        sections: split && p.ids.length ? p.ids : null, // the part's sections (null: the whole packet)
        label,
        title: `${packet.title}${split ? ` — ${label || `part ${k + 1}/${parts.length}`}` : ""}`,
        learnMin: Math.round(p.lines.length * LEARN_MIN_PER_LINE + traps[k].length * LEARN_MIN_PER_TRAP + (first ? LEARN_CONCEPTS_MIN : concepts ? LEARN_SECTION_CONCEPTS_MIN : 0)),
        reviewMin: Math.round(p.lines.length * REVIEW_MIN_PER_LINE + traps[k].length * REVIEW_MIN_PER_TRAP + (concepts ? REVIEW_PUZZLES_MIN : 0)),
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

// ---------- lessons ----------
// The week has a number of lessons, not fixed study days: do them whenever you
// like. A lesson is what's due when you start it (reviews first, most overdue
// first, then new material if there's room) and stays fixed until it's done.
// The review gaps count from the days you actually studied.

/** Settings with defaults. Older plans stored minutes per weekday (`week`). */
export function planSettings(settings, courses) {
  const s = { ...(settings || {}) };
  if (s.lessons == null && Array.isArray(s.week)) {
    const days = s.week.filter((m) => m > 0);
    if (days.length) {
      s.lessons = days.length;
      s.minutes = Math.round(days.reduce((a, b) => a + b, 0) / days.length);
    }
  }
  delete s.week;
  return { ...DEFAULT_SETTINGS, order: defaultOrder(courses), ...s };
}

/** How far apart N lessons a week fall: "2–3 days" for three. */
export const gapLabel = (n) => (n <= 1 ? "week" : n >= 7 ? "day" : `${Math.floor(7 / n)}–${Math.ceil(7 / n)} days`);

export const weekStart = (s) => addDays(s, -((weekday(s) + 6) % 7)); // the Monday of the week

/** Which tasks of a lesson are done (tasks whose part no longer exists count as done). */
export function lessonStatus(state, lesson, unitIds = null) {
  const done = lesson.tasks.map((t) => (unitIds && !unitIds.has(t.unit)) || (state.units?.[t.unit]?.attempts || []).some((a) => a.lesson === lesson.id));
  return { done, started: done.some(Boolean), finished: !!lesson.closed || done.every(Boolean) };
}

/**
 * Lessons you've had, by date: started lessons, plus one per day for sessions outside
 * a lesson (logged before lessons existed, or practice credited by creditPractice) —
 * those carry their `tasks`.
 */
export function lessonLog(state) {
  const out = [];
  for (const l of state.lessons || []) if (lessonStatus(state, l).started) out.push({ date: l.date, lesson: l });
  const loose = new Map();
  for (const [unit, u] of Object.entries(state.units || {})) {
    let looks = 0;
    for (const a of u.attempts || []) {
      if (a.counted) looks += 1;
      if (a.lesson) continue;
      if (!loose.has(a.date)) loose.set(a.date, []);
      loose.get(a.date).push({ unit, kind: a.kind, look: a.counted ? looks : looks + 1, auto: !!a.auto });
    }
  }
  for (const [date, tasks] of loose) out.push({ date, lesson: null, tasks });
  return out.sort((a, b) => a.date.localeCompare(b.date));
}

/** The lesson in progress: the latest lesson, unless it's finished, or was opened on an earlier day and never started. */
export function openLesson(state, date) {
  const l = [...(state.lessons || [])].sort((a, b) => (a.at || "").localeCompare(b.at || "")).at(-1);
  if (!l) return null;
  const s = lessonStatus(state, l);
  return !s.finished && (s.started || l.date === date) ? l : null;
}

const statusMap = (units, state) => new Map(units.map((u) => [u.id, { ...unitStatus(state.units?.[u.id]) }]));
function applyLook(s, date) {
  s.looks += 1;
  s.last = date;
  s.nextDue = addDays(date, s.looks <= GAPS.length ? GAPS[s.looks - 1] : REFRESH_DAYS);
}

// One lesson on `date` with `cap` minutes: due reviews first, then the next new part if there's room.
function planOne(units, st, date, cap) {
  const tasks = [];
  let used = 0;
  const due = units
    .filter((u) => { const s = st.get(u.id); return s.nextDue && s.nextDue <= date; })
    .sort((a, b) => st.get(a.id).nextDue.localeCompare(st.get(b.id).nextDue) || st.get(a.id).looks - st.get(b.id).looks);
  for (const u of due) {
    const s = st.get(u.id);
    if (used + u.reviewMin > cap && tasks.length) continue;
    const look = s.looks + 1;
    tasks.push({ kind: look > 8 ? "refresh" : "review", unit: u, look, minutes: u.reviewMin, overdue: daysBetween(s.nextDue, date) });
    used += u.reviewMin;
    applyLook(s, date);
  }
  if (cap >= MIN_FOR_NEW) {
    const next = units.find((u) => st.get(u.id).looks === 0);
    if (next && used + next.learnMin <= cap + LEARN_STRETCH) {
      tasks.push({ kind: "learn", unit: next, look: 1, minutes: next.learnMin, overdue: 0 });
      used += next.learnMin;
      applyLook(st.get(next.id), date);
    }
  }
  return { tasks, used };
}

/** The lesson you'd get by starting one on `date`. */
export function nextLesson({ units, state, settings, date }) {
  return planOne(units, statusMap(units, state), date, settings.minutes);
}

/**
 * The lessons ahead. This week: the lessons still open, spaced about 7/N days
 * after your last one (squeezed into the days left when you're behind); then N a
 * week (Mon, Wed, Sat for three). `pending`: the tasks of the lesson in progress,
 * counted as done today. Also: when everything is learned and reaches look 8.
 */
export function projectLessons({ units, state, settings, from, weeks = 60, pending = [] }) {
  const N = Math.max(1, settings.lessons);
  const gap = 7 / N;
  const st = statusMap(units, state);
  for (const t of pending) if (st.has(t.unit.id)) applyLook(st.get(t.unit.id), from);
  const log = lessonLog(state);
  const monday = weekStart(from);
  const sunday = addDays(monday, 6);
  const doneWeek = log.filter((x) => x.date >= monday && x.date <= sunday).length;
  const hadToday = log.some((x) => x.date === from);
  const last = log.at(-1)?.date || null;

  const dates = [];
  const left = Math.max(0, N - doneWeek);
  const start = hadToday ? addDays(from, 1) : from;
  if (left && start <= sunday) {
    const span = daysBetween(start, sunday);
    const first = last ? Math.max(0, daysBetween(start, addDays(last, Math.round(gap)))) : 0;
    let offs = Array.from({ length: left }, (_, k) => Math.round(first + k * gap));
    if (offs.at(-1) > span) offs = left === 1 ? [Math.min(first, span)] : Array.from({ length: left }, (_, k) => Math.round((k * span) / (left - 1)));
    for (const o of offs) dates.push(addDays(start, o));
  }
  for (let w = 1; w <= weeks; w++) {
    const m = addDays(monday, 7 * w);
    for (let k = 0; k < N; k++) dates.push(addDays(m, Math.min(6, Math.round(k * gap))));
  }

  const lessons = [];
  let allLearned = units.every((u) => st.get(u.id).looks > 0) ? from : null;
  let eighth = units.every((u) => st.get(u.id).looks >= 8) ? from : null;
  for (const date of dates) {
    const { tasks, used } = planOne(units, st, date, settings.minutes);
    lessons.push({ date, week: weekStart(date), cap: settings.minutes, used, tasks });
    if (!allLearned && units.every((u) => st.get(u.id).looks > 0)) allLearned = date;
    if (!eighth && units.every((u) => st.get(u.id).looks >= 8)) eighth = date;
  }
  // The last part learned reaches its 8th look about a year later (sum of the gaps).
  if (allLearned && !eighth) eighth = addDays(allLearned, GAPS.reduce((a, b) => a + b, 0));
  return { lessons, allLearned, eighth, monday, doneWeek, hadToday };
}

/**
 * Should a reminder go out on `date`? Yes when this week's lessons aren't done,
 * you haven't had one today and the plan's next lesson falls today — or a lesson
 * you started earlier is unfinished. Returns { kind, tasks, minutes } or null.
 */
export function reminderFor({ units, state, settings, date }) {
  const ids = new Set(units.map((u) => u.id));
  const open = openLesson(state, date);
  if (open && open.date < date) {
    const st = lessonStatus(state, open, ids);
    const tasks = open.tasks.filter((t, i) => !st.done[i]).map((t) => ({ ...t, unit: units.find((u) => u.id === t.unit) }));
    if (tasks.length) return { kind: "finish", tasks, minutes: tasks.reduce((m, t) => m + (t.minutes || 0), 0), since: open.date };
  }
  const p = projectLessons({ units, state, settings, from: date, weeks: 0 });
  const first = p.lessons[0];
  if (!first || first.date !== date || p.hadToday) return null;
  return first.tasks.length ? { kind: "lesson", tasks: first.tasks, minutes: first.used, number: p.doneWeek + 1, of: settings.lessons } : null;
}

/** Record a finished session (returns a copy of the state). `lesson`: the id of the lesson it belongs to. */
export function record(state, unitId, { kind, acc, date = today(), lesson = null }) {
  const next = structuredClone(state);
  const rec = (next.units[unitId] ||= { attempts: [] });
  rec.attempts.push({
    id: Math.random().toString(36).slice(2, 10), // sessions from several devices are merged by id
    at: new Date().toISOString(),
    date,
    kind,
    acc: Math.round(acc * 100) / 100,
    counted: kind === "learn" || acc >= PASS,
    ...(lesson ? { lesson } : {}),
  });
  return next;
}

/** Open a lesson with these tasks (returns { state, lesson }). */
export function startLesson(state, tasks, date = today()) {
  const lesson = {
    id: Math.random().toString(36).slice(2, 10),
    date,
    at: new Date().toISOString(),
    tasks: tasks.map((t) => ({ unit: t.unit.id, kind: t.kind, look: t.look, minutes: t.minutes })),
  };
  return { state: { ...state, lessons: [...(state.lessons || []), lesson] }, lesson };
}

/** End a lesson early: the tasks left over come back in the next one. */
export function closeLesson(state, id) {
  return { ...state, lessons: (state.lessons || []).map((l) => (l.id === id ? { ...l, closed: true } : l)) };
}

// ---------- practice outside a lesson ----------
// A lesson's tasks are goals, wherever you reach them: the Course tab, a session
// you left before its end, another device. A part counts as learned once you've
// played every one of its lines (and traps) to the end; a review counts once
// you've played every line since the look became due — scored like a session from
// your first try at each line that day (moves shown by a hint count as missed).
// The credit goes to the lesson that asked for it (one from around that day, or
// the lesson in progress); without one, to the lesson you'd have got by starting
// one that day, if it holds this task — otherwise it's a study session of its own.
// Ids come from the practice, so devices crediting the same practice agree.

const LESSON_SLACK = 2; // days between a lesson and the practice that fulfils it
const kindClass = (k) => (k === "learn" ? "learn" : "review");
const localDay = (s) => iso(new Date(s));
const sum = (xs, f) => xs.reduce((n, x) => n + (x[f] || 0), 0);

/** The tasks the practice in `training` fulfils. */
function practiceFound(units, state, training, date, dayOf) {
  const found = [];
  for (const u of units) {
    const recs = [...u.lines, ...(u.traps || [])].map((l) => training.lines[`${u.color}:${l.sans.join(" ")}`]);
    if (!recs.length) continue;
    const s = unitStatus(state.units?.[u.id]);
    if (s.looks === 0) {
      if (!recs.every((r) => r && r.passes > 0)) continue;
      const at = recs.map((r) => r.first || r.last).filter(Boolean).sort().at(-1) || null;
      const day = at && dayOf(at) < date ? dayOf(at) : date;
      const tries = recs.map((r) => r.try).filter(Boolean);
      const graded = sum(tries, "right") + sum(tries, "wrong");
      found.push({ unit: u, kind: "learn", look: 1, acc: graded ? sum(tries, "right") / graded : 1, counted: true, day, at, id: `auto-${u.id}-1` });
    } else if (s.nextDue && s.nextDue <= date) {
      const tries = recs.map((r) => r?.try);
      if (!tries.every((t) => t && t.date >= s.nextDue && t.date <= date)) continue;
      const all = sum(tries, "right") + sum(tries, "wrong") + sum(tries, "help");
      const acc = all ? sum(tries, "right") / all : 1;
      const look = s.looks + 1;
      const day = tries.map((t) => t.date).sort().at(-1);
      const at = tries.map((t) => t.at).filter(Boolean).sort().at(-1) || null;
      found.push({ unit: u, kind: look > 8 ? "refresh" : "review", look, acc, counted: acc >= PASS, day, at, id: `auto-${u.id}-${look}-${day}` });
    }
  }
  return found.sort((a, b) => a.day.localeCompare(b.day) || (a.at || "").localeCompare(b.at || ""));
}

// The lesson a credit belongs to (adds the lesson to `state` when it's the one you'd have got that day).
function lessonFor(state, units, settings, f, ids) {
  const wants = (t) => t.unit === (f.unit.id ?? f.unit) && kindClass(t.kind) === kindClass(f.kind);
  const pending = (l) => {
    const st = lessonStatus(state, l, ids);
    return !l.closed && l.tasks.some((t, i) => !st.done[i] && wants(t));
  };
  const open = openLesson(state, f.day);
  const fits = (state.lessons || []).filter((l) => pending(l) && (l === open || Math.abs(daysBetween(l.date, f.day)) <= LESSON_SLACK));
  if (fits.length) return fits.sort((a, b) => (a.at || "").localeCompare(b.at || "")).at(-1);
  const id = `auto-${f.day}`;
  if ((state.lessons || []).some((l) => l.id === id)) return null;
  const would = planOne(units, statusMap(units, state), f.day, settings.minutes);
  if (!would.tasks.some((t) => wants({ ...t, unit: t.unit.id }))) return null;
  const lesson = {
    id,
    date: f.day,
    at: f.at || `${f.day}T12:00:00.000Z`,
    auto: true,
    tasks: would.tasks.map((t) => ({ unit: t.unit.id, kind: t.kind, look: t.look, minutes: t.minutes })),
  };
  state.lessons = [...(state.lessons || []), lesson];
  return lesson;
}

/**
 * Credit practice done outside a session to the plan. Returns { state, credited }:
 * the new state (a copy; the same object when nothing was credited) and the tasks
 * credited — { unit, kind, look, acc, counted, day, lesson, lessonDone }.
 * `dayOf`: the local date of an ISO time (the device's time zone).
 */
export function creditPractice({ units, state, settings, training, date = today(), dayOf = localDay }) {
  if (!training?.lines || !units.length) return { state, credited: [] };
  const found = practiceFound(units, state, training, date, dayOf);
  if (!found.length) return { state, credited: [] };
  const ids = new Set(units.map((u) => u.id));
  const next = structuredClone(state);
  next.units ||= {};
  const credited = [];
  for (const f of found) {
    const rec = (next.units[f.unit.id] ||= { attempts: [] });
    if (rec.attempts.some((a) => a.id === f.id)) continue;
    const lesson = lessonFor(next, units, settings, f, ids);
    rec.attempts.push({
      id: f.id,
      at: f.at || new Date().toISOString(),
      date: f.day,
      kind: f.kind,
      acc: Math.round(f.acc * 100) / 100,
      counted: f.counted,
      auto: true,
      ...(lesson ? { lesson: lesson.id } : {}),
    });
    credited.push({ ...f, lesson: lesson?.id || null });
  }
  for (const c of credited) {
    const l = c.lesson && next.lessons.find((x) => x.id === c.lesson);
    c.lessonDone = l ? lessonStatus(next, l, ids).finished : false;
  }
  return credited.length ? { state: next, credited } : { state, credited };
}

/** A part's name, short: "Caro-Kann · Advance", "London 2/3". */
export const unitShortTitle = (u) => `${u.packet.title.split(":")[0]}${u.label ? ` · ${u.label}` : u.parts > 1 ? ` ${u.part}/${u.parts}` : ""}`;
