// Study reminders, sent from the private data repo's GitHub workflow
// (study-reminder.yml). tools/build-reminder.mjs bundles this file together with
// the app's planner into .github/reminder/remind.cjs; tools/deploy-reminder.sh
// installs both. It reads the synced files at the repo root and asks the app's
// planner whether a lesson is due today (the week has N lessons, spaced about
// 7/N days apart from the days you actually studied, until the week's are done);
// then it sends a Web Push to every phone that turned reminders on
// (reminders.json, written by the phone app).
//
// MODE: "schedule" (hourly: remind at each phone's hour when a lesson is due),
//       "confirm"  (reminders.json changed: confirm a phone that just turned them on),
//       "test"     (send a test to every phone now).
import fs from "node:fs";
import path from "node:path";
import webpush from "web-push";
import { buildUnits, planSettings, projectLessons, reminderFor, creditPractice } from "../../frontend/src/components/plan/planner.js";

const DIR = process.env.DATA_DIR || ".";
const STATE_FILE = process.env.STATE_FILE || ".reminder-state/state.json";
const MODE = process.env.MODE || "schedule";
const WINDOW_HOURS = 3; // GitHub may start a scheduled run late: still remind within this window
const CONFIRM_MINUTES = 30; // only confirm a change this recent
const APP_URL = "./?open=plan";

const log = (...a) => console.log(...a);
function readJson(name, fallback = null) {
  try {
    return JSON.parse(fs.readFileSync(path.join(DIR, name), "utf8"));
  } catch {
    return fallback;
  }
}

/** Date (YYYY-MM-DD) and hour in a time zone. */
function localParts(now, tz) {
  const f = new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", hourCycle: "h23" });
  const p = Object.fromEntries(f.formatToParts(now).map((x) => [x.type, x.value]));
  return { date: `${p.year}-${p.month}-${p.day}`, hour: Number(p.hour) };
}

const hh = (h) => `${String(h).padStart(2, "0")}:00`;
const kindLabel = (t) => (t.kind === "learn" ? "Learn" : t.kind === "refresh" ? "Refresher" : `Look ${t.look}/8`);
const shortTitle = (u) => `${u.packet.title.split(":")[0]}${u.label ? ` · ${u.label}` : u.parts > 1 ? ` ${u.part}/${u.parts}` : ""}`;
const dayLabel = (date) => new Date(`${date}T12:00:00Z`).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });

function taskLines(tasks, max = 4) {
  const lines = tasks.slice(0, max).map((t) => `${kindLabel(t)} · ${shortTitle(t.unit)}`);
  if (tasks.length > max) lines.push(`+${tasks.length - max} more`);
  return lines.join("\n");
}

function planner() {
  const courses = { white: readJson("course-white.json"), black: readJson("course-black.json") };
  if (!courses.white?.packets || !courses.black?.packets) return null;
  const raw = readJson("study-plan.json", { version: 1, settings: null, units: {} });
  const plan = { version: 1, units: {}, ...raw, settings: planSettings(raw.settings, courses) };
  const units = buildUnits(courses, plan.settings.order);
  const training = readJson("training.json");
  // Practice outside a lesson counts as the app counts it (creditPractice), even
  // if the app hasn't saved that yet: no reminder for a lesson you've already done.
  const state = (date, tz) =>
    creditPractice({ units, state: plan, settings: plan.settings, training, date, dayOf: (s) => localParts(new Date(s), tz).date }).state;
  return {
    settings: plan.settings,
    // A lesson to remind of on `date` (as the app's week view shows it), or null.
    remind: (date, tz) => reminderFor({ units, state: state(date, tz), settings: plan.settings, date }),
    // The lessons ahead from `date`.
    ahead: (date, tz) => projectLessons({ units, state: state(date, tz), settings: plan.settings, from: date, weeks: 4 }).lessons,
  };
}

async function main() {
  const reminders = readJson("reminders.json", { devices: {} });
  const devices = Object.entries(reminders?.devices || {});
  const state = (() => {
    try {
      return { sent: {}, confirmed: {}, ...JSON.parse(fs.readFileSync(STATE_FILE, "utf8")) };
    } catch {
      return { sent: {}, confirmed: {} };
    }
  })();
  const before = JSON.stringify(state);
  const active = devices.filter(([, d]) => d.enabled && d.subscription?.endpoint);
  log(`mode ${MODE} · ${devices.length} device(s), ${active.length} with reminders on`);

  if (active.length) {
    if (!process.env.VAPID_PRIVATE_KEY || !process.env.VAPID_PUBLIC_KEY) {
      console.log("::warning::The VAPID_PRIVATE_KEY secret is missing — no reminders can be sent (see tools/deploy-reminder.sh).");
      return finish(state, before);
    }
    webpush.setVapidDetails(process.env.VAPID_SUBJECT || "https://yannikstahl.github.io/chess-repertoire/", process.env.VAPID_PUBLIC_KEY, process.env.VAPID_PRIVATE_KEY);
  }
  const p = active.length ? planner() : null;
  if (active.length && !p) log("no course files: nothing to plan");
  const now = new Date();
  let failed = 0;

  async function send(id, d, payload) {
    try {
      await webpush.sendNotification(d.subscription, JSON.stringify({ url: APP_URL, ...payload }), { TTL: WINDOW_HOURS * 3600, urgency: "normal" });
      log(`${d.name || id}: sent “${payload.title}”`);
      return true;
    } catch (e) {
      if (e.statusCode === 404 || e.statusCode === 410) log(`${d.name || id}: the subscription has expired — turn reminders on again in the app`);
      else {
        failed++;
        log(`${d.name || id}: push failed (${e.statusCode || ""} ${e.body || e.message})`);
      }
      return false;
    }
  }

  const when = (hour) => `At ${hh(hour)} on the days your plan suggests a lesson (${p.settings.lessons} a week).`;
  for (const [id, d] of p ? active : []) {
    const tz = d.tz || "Europe/Berlin";
    const hour = Number.isFinite(d.hour) ? d.hour : 18;
    const { date, hour: nowHour } = localParts(now, tz);

    if (MODE === "test") {
      const r = p.remind(date, tz);
      const next = p.ahead(date, tz).find((l) => l.tasks.length);
      await send(id, d, {
        title: "Test from your reminder service",
        body: r ? `Today: ~${r.minutes} min\n${taskLines(r.tasks)}` : next ? `No lesson due today. Next: ${dayLabel(next.date)} — ${taskLines(next.tasks, 2)}` : "Nothing scheduled.",
        tag: "test",
      });
      continue;
    }

    if (MODE === "confirm") {
      const fresh = d.updated && now - new Date(d.updated) < CONFIRM_MINUTES * 60000;
      if (d.silent || !fresh || (state.confirmed[id] || "") >= d.updated) continue;
      state.confirmed[id] = d.updated;
      // Today counts while today's reminder is still to come (before or within its window).
      const r = nowHour < hour + WINDOW_HOURS && state.sent[id] !== date ? p.remind(date, tz) : null;
      const next = r ? { date, tasks: r.tasks } : p.ahead(date, tz).find((l) => l.tasks.length && l.date > date);
      const nextLine = next ? `Next: ${next.date === date ? "today" : dayLabel(next.date)} — ${taskLines(next.tasks, 2)}` : "Nothing scheduled in the next four weeks.";
      await send(id, d, { title: "Study reminders are on ✓", body: `${when(hour)}\n${nextLine}`, tag: "confirm" });
      continue;
    }

    // schedule: once per day, at the phone's hour (or a little later if the run was delayed)
    if (state.sent[id] === date || nowHour < hour || nowHour >= hour + WINDOW_HOURS) continue;
    state.sent[id] = date;
    const r = p.remind(date, tz);
    if (!r) {
      log(`${d.name || id}: no lesson due today`);
      continue;
    }
    const title = r.kind === "finish" ? `Finish your lesson: ~${r.minutes} min left` : `Lesson ${r.number} of ${r.of} this week: ~${r.minutes} min`;
    await send(id, d, { title, body: taskLines(r.tasks), tag: `study-${date}` });
  }
  finish(state, before);
  if (failed) process.exitCode = 1;
}

function finish(state, before) {
  const changed = JSON.stringify(state) !== before;
  if (changed) {
    fs.mkdirSync(path.dirname(STATE_FILE), { recursive: true });
    fs.writeFileSync(STATE_FILE, JSON.stringify(state));
  }
  if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, `changed=${changed}\n`);
}

main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
