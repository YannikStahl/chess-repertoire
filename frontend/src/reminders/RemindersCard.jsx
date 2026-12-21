import { useEffect, useState } from "react";
import { loadConfig } from "../sync/sync.js";
import { pushSupport, permission, myReminder, enableReminders, disableReminders, setReminderHour, testNotification } from "./push.js";
import { gapLabel } from "../components/plan/planner.js";

const HOURS = Array.from({ length: 16 }, (_, i) => i + 7); // 7:00 … 22:00 (the reminder service runs in that window)
const hh = (h) => `${String(h).padStart(2, "0")}:00`;

/** Phone: turn study reminders on or off and pick the time. */
export default function RemindersCard({ lessons = 3 }) {
  const support = pushSupport();
  const [mine, setMine] = useState(undefined);
  const [hour, setHour] = useState(18);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);
  useEffect(() => {
    myReminder().then((m) => {
      setMine(m);
      if (m?.hour != null) setHour(m.hour);
    });
  }, []);
  if (support === "nokey" || mine === undefined) return null;

  const when = `on the days the plan suggests a lesson (about every ${gapLabel(lessons)}, until this week's ${lessons} ${lessons === 1 ? "is" : "are"} done)`;
  const on = !!mine?.enabled && permission() === "granted";
  const connected = !!loadConfig();

  async function run(fn, done) {
    setBusy(true);
    setMsg(null);
    try {
      const r = await fn();
      if (r !== undefined) setMine(r);
      if (done) setMsg({ ok: true, text: done });
    } catch (e) {
      setMsg({ ok: false, text: e.message || String(e) });
    } finally {
      setBusy(false);
    }
  }

  let body;
  if (support === "ios-install") {
    body = <p className="muted">On iPhone, reminders work in the app on your home screen: Share → <b>Add to Home Screen</b>, then open it from there and turn them on.</p>;
  } else if (support !== "ok") {
    body = <p className="muted">This browser can't receive push notifications.</p>;
  } else if (!connected) {
    body = <p className="muted">Connect sync first: the reminder service reads your study plan from the data repo.</p>;
  } else if (on) {
    body = (
      <>
        <p>
          On — at{" "}
          <select value={hour} disabled={busy} onChange={(e) => { const h = +e.target.value; setHour(h); run(() => setReminderHour(h)); }}>
            {HOURS.map((h) => (
              <option key={h} value={h}>{hh(h)}</option>
            ))}
          </select>{" "}
          {when}, with what the lesson holds. None on a day you've already had a lesson or when nothing is due.
        </p>
        <div className="rem-actions">
          <button className="btn ghost" disabled={busy} onClick={() => run(() => testNotification().then(() => undefined), "Sent a test notification to this phone.")}>
            Show a test
          </button>
          <button className="btn ghost" disabled={busy} onClick={() => run(disableReminders, "Reminders are off.")}>
            Turn off
          </button>
        </div>
      </>
    );
  } else {
    body = (
      <>
        <p>
          Get a notification at{" "}
          <select value={hour} disabled={busy} onChange={(e) => setHour(+e.target.value)}>
            {HOURS.map((h) => (
              <option key={h} value={h}>{hh(h)}</option>
            ))}
          </select>{" "}
          {when}.
        </p>
        {permission() === "denied" && <p className="muted">Notifications are blocked for this app — allow them in the phone's settings first.</p>}
        <div className="rem-actions">
          <button className="btn" disabled={busy} onClick={() => run(() => enableReminders(hour), "Reminders are on. A confirmation arrives in a minute or two.")}>
            {busy ? "Turning on…" : "Turn on reminders"}
          </button>
        </div>
      </>
    );
  }

  return (
    <section className="panel reminders">
      <h2>🔔 Study reminders</h2>
      {body}
      {msg && <p className={`rem-msg${msg.ok ? " ok" : " bad"}`}>{msg.text}</p>}
    </section>
  );
}
