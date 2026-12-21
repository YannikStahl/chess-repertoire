// Merging study progress from two devices.
//
// training.json — one spaced-repetition item per position. Every review adds 1
// to reps (right) or lapses (wrong), so reps + lapses counts the reviews: the
// version with more reviews is the newer one. Ties (both devices reviewed the
// same position the same number of times) go to the later review time.
//
// study-plan.json — the study sessions per unit are a log: the union of both
// logs (deduplicated by id) is the merged log; so are the lessons. Settings: the
// later change wins.

const reviews = (it) => (it?.reps || 0) + (it?.lapses || 0);

function newerItem(a, b) {
  if (!a) return b;
  if (!b) return a;
  const ra = reviews(a);
  const rb = reviews(b);
  if (ra !== rb) return ra > rb ? a : b;
  const la = a.last || "";
  const lb = b.last || "";
  if (la !== lb) return la > lb ? a : b;
  // Same reviews: a "legacy" mark (records from the old drill) is a later
  // decision, so it wins; otherwise any deterministic choice, the same on every device.
  if (!!a.legacy !== !!b.legacy) return a.legacy ? a : b;
  return stable(a) >= stable(b) ? a : b;
}

// Per-line records (lines: { "<color>:<moves>": { passes, clean, last, learned } }):
// the one with more completed passes is newer; ties go to the later pass.
function newerLine(a, b) {
  if (!a) return b;
  if (!b) return a;
  if ((a.passes || 0) !== (b.passes || 0)) return (a.passes || 0) > (b.passes || 0) ? a : b;
  if ((a.last || "") !== (b.last || "")) return (a.last || "") > (b.last || "") ? a : b;
  return stable(a) >= stable(b) ? a : b;
}

export function mergeTraining(a, b) {
  const items = { ...(a?.items || {}) };
  for (const [k, it] of Object.entries(b?.items || {})) items[k] = newerItem(items[k], it);
  const lines = { ...(a?.lines || {}) };
  for (const [k, l] of Object.entries(b?.lines || {})) lines[k] = newerLine(lines[k], l);
  const out = { version: 1, ...(a || {}), items };
  if (Object.keys(lines).length) out.lines = lines;
  return out;
}

const attemptKey = (x) => x.id || `${x.date}|${x.kind}|${x.acc}|${x.counted}`;

export function mergePlan(a, b) {
  if (!a) return b || null;
  if (!b) return a;
  const units = {};
  for (const id of new Set([...Object.keys(a.units || {}), ...Object.keys(b.units || {})])) {
    const seen = new Map();
    for (const x of [...(a.units?.[id]?.attempts || []), ...(b.units?.[id]?.attempts || [])]) {
      if (!seen.has(attemptKey(x))) seen.set(attemptKey(x), x);
    }
    // Deterministic order (date, time, key), so both devices produce the same log.
    const attempts = [...seen.values()].sort(
      (x, y) => (x.date || "").localeCompare(y.date || "") || (x.at || "").localeCompare(y.at || "") || attemptKey(x).localeCompare(attemptKey(y)),
    );
    units[id] = { ...(a.units?.[id] || {}), ...(b.units?.[id] || {}), attempts };
  }
  const sa = a.settings;
  const sb = b.settings;
  const settings = !sa ? sb : !sb ? sa : (sb.updated || "") > (sa.updated || "") ? sb : sa;
  // Lessons (the week's study sessions): the union by id; one closed early on either device stays closed.
  const lessons = new Map();
  for (const l of [...(a.lessons || []), ...(b.lessons || [])]) {
    const cur = lessons.get(l.id);
    lessons.set(l.id, cur ? { ...cur, ...l, closed: !!(cur.closed || l.closed) || undefined } : l);
  }
  const out = { ...a, version: 1, units, settings: settings ?? null };
  if (lessons.size) out.lessons = [...lessons.values()].sort((x, y) => (x.at || "").localeCompare(y.at || "") || x.id.localeCompare(y.id));
  return out;
}

// reminders.json — study reminders, one record per device (its push
// subscription, reminder hour and time zone): the later change of a device wins.
export function mergeReminders(a, b) {
  if (!a) return b || null;
  if (!b) return a;
  const devices = { ...(a.devices || {}) };
  for (const [id, d] of Object.entries(b.devices || {})) {
    const cur = devices[id];
    devices[id] = !cur || (d.updated || "") > (cur.updated || "") || ((d.updated || "") === (cur.updated || "") && stable(d) > stable(cur)) ? d : cur;
  }
  return { ...a, version: 1, devices };
}

/** JSON with sorted keys: equal data gives equal strings, whatever the key order. */
export function stable(v) {
  if (Array.isArray(v)) return `[${v.map(stable).join(",")}]`;
  if (v && typeof v === "object") {
    return `{${Object.keys(v)
      .filter((k) => v[k] !== undefined)
      .sort()
      .map((k) => `${JSON.stringify(k)}:${stable(v[k])}`)
      .join(",")}}`;
  }
  return JSON.stringify(v ?? null);
}

export async function hashOf(v) {
  if (v == null) return null;
  const bytes = new TextEncoder().encode(stable(v));
  const d = await crypto.subtle.digest("SHA-256", bytes);
  return [...new Uint8Array(d)].map((x) => x.toString(16).padStart(2, "0")).join("");
}
