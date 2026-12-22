// Progress per course line, stored in training.json under `lines`:
//   { "<color>:<moves>": { passes, clean, misses, first, last, learned, try } }
// passes  = rounds the line has passed: the first time through (mistakes or not),
//           then every repetition played without a mistake
// clean   = times you played it to the end without a single mistake
// misses  = times you played it to the end with a mistake after the first time
//           (those don't count as a repetition: the line comes again)
// first   = when you first played it to the end
// learned = when the first clean pass happened (a line counts as learned from then on)
// try     = your first play of it on the latest day you played it: { date, at, right,
//           wrong, help } (your moves right / wrong at the first attempt / played with
//           the hint). The study plan scores a review from these (planner.js).

export const lineKey = (color, line) => `${color}:${line.sans.join(" ")}`;
export const lineRecord = (training, color, line) => training?.lines?.[lineKey(color, line)] || null;
export const passesOf = (training, color, line) => lineRecord(training, color, line)?.passes || 0;
export const isLineLearned = (training, color, line) => (lineRecord(training, color, line)?.clean || 0) > 0;

/**
 * The record after playing the line to the end. The first time through always
 * counts; after that only a clean play counts as a repetition. `tally`: your
 * moves in this play ({ right, wrong, help }); the day's first play keeps its score.
 */
export function recordPass(prev, clean, now = new Date().toISOString(), tally = null) {
  const r = prev || { passes: 0, clean: 0 };
  const counts = clean || !(r.passes > 0);
  const out = {
    ...r,
    passes: (r.passes || 0) + (counts ? 1 : 0),
    clean: (r.clean || 0) + (clean ? 1 : 0),
    last: now,
  };
  if (!prev) out.first = now;
  if (!counts) out.misses = (r.misses || 0) + 1;
  if (r.learned || clean) out.learned = r.learned || now;
  if (tally) {
    const d = new Date(now);
    const day = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    if (r.try?.date !== day) out.try = { date: day, at: now, right: tally.right || 0, wrong: tally.wrong || 0, help: tally.help || 0 };
  }
  return out;
}

/**
 * Where a set of lines stands: how many you went through, how many are learned,
 * and — once all were gone through — the current repetition (stage) and how far into it you are.
 */
export function packetProgress(training, color, lines) {
  const passes = lines.map((l) => passesOf(training, color, l));
  const total = lines.length;
  const through = passes.filter((p) => p > 0).length;
  const learned = lines.filter((l) => isLineLearned(training, color, l)).length;
  const stage = total ? Math.min(...passes) : 0; // 0 = still going through for the first time
  const repeated = passes.filter((p) => p > stage).length; // done in the current repetition
  return { total, through, learned, stage, repeated, repeating: total > 0 && stage > 0 };
}

/**
 * Lines finished before line records existed only live in this device's drill
 * rounds: count them as gone through once (not learned — we can't know if they were clean).
 */
export function importLocalRounds(training) {
  if (typeof localStorage === "undefined" || localStorage.getItem("lines.imported")) return null;
  const lines = { ...(training?.lines || {}) };
  let added = 0;
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    const m = k && k.match(/^drill\.round\.(?:course|plan):(white|black):/);
    if (!m) continue;
    try {
      for (const id of JSON.parse(localStorage.getItem(k)).done || []) {
        const key = `${m[1]}:${id}`;
        if (!lines[key]) {
          lines[key] = { passes: 1, clean: 0, last: new Date().toISOString() };
          added++;
        }
      }
    } catch {}
  }
  localStorage.setItem("lines.imported", "1");
  return added ? { ...training, lines } : null;
}
