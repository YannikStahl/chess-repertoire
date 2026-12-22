import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "../../api.js";
import { buildUnits, planSettings, creditPractice, today, unitShortTitle, PASS } from "./planner.js";
import "./credit.css";

// Practice outside the planner (the Course tab, a session left early, another
// device) counts for the study plan once it covers a lesson's task — see
// creditPractice in planner.js. Here: running it from anywhere in the app, and
// telling you when it happened.

let courseCache = null;
if (typeof window !== "undefined") {
  window.addEventListener("data-synced", (e) => {
    if ((e.detail?.pulled || []).some((p) => p.startsWith("course-"))) courseCache = null;
  });
}
async function loadCourses() {
  if (!courseCache) {
    const [white, black] = await Promise.all([api.getCourse("white"), api.getCourse("black")]);
    if (!white?.packets || !black?.packets) return null;
    courseCache = { white, black };
  }
  return courseCache;
}

/** Credit your practice to the saved study plan; returns what was credited (with unit objects). */
export async function creditSavedPlan(training) {
  const courses = await loadCourses();
  if (!courses || !training) return [];
  const raw = (await api.getStudyPlan()) || {};
  const settings = planSettings(raw.settings, courses);
  const units = buildUnits(courses, settings.order);
  const r = creditPractice({ units, state: { version: 1, units: {}, ...raw }, settings, training, date: today() });
  if (!r.credited.length) return [];
  await api.saveStudyPlan(r.state);
  return r.credited;
}

/**
 * Outside the plan view: credit practice after each finished line (`tick`) and
 * once on load. Returns [credited | null, dismiss].
 */
export function usePracticeCredit(training, tick, enabled) {
  const [note, setNote] = useState(null);
  const ref = useRef(training);
  ref.current = training;
  const loaded = !!training;
  useEffect(() => {
    if (!enabled || !loaded) return;
    const t = setTimeout(() => {
      creditSavedPlan(ref.current)
        .then((c) => c.length && setNote(c))
        .catch(() => {});
    }, 1200);
    return () => clearTimeout(t);
  }, [tick, enabled, loaded]);
  const dismiss = useCallback(() => setNote(null), []);
  return [note, dismiss];
}

const pieceOf = (u) => (u.color === "white" ? "♙" : "♟");

/** One line of text per credited task. */
export function creditLines(credited) {
  return credited.map((c) => {
    const name = `${pieceOf(c.unit)} ${unitShortTitle(c.unit)}`;
    if (c.kind === "learn") return `✓ Learned ${name} — look 1 of 8`;
    const look = c.kind === "refresh" ? "Refresher" : `Look ${c.look}/8`;
    const pct = Math.round(c.acc * 100);
    return c.counted
      ? `✓ ${look} · ${name} (${pct}%)`
      : `✗ ${look} · ${name}: ${pct}%, under ${Math.round(PASS * 100)}% — it comes back in your next lesson`;
  });
}

/** A floating note: what your practice just counted for in the study plan. */
export function PracticeCreditNote({ credited, onClose, onOpen }) {
  useEffect(() => {
    const t = setTimeout(onClose, 15000);
    return () => clearTimeout(t);
  }, [credited, onClose]);
  const lessonDone = credited.some((c) => c.lessonDone);
  return (
    <div className="credit-note" role="status">
      <div className="cn-body">
        <b>Counts for your study plan{lessonDone ? " — lesson complete ✓" : ""}</b>
        <ul>
          {creditLines(credited).map((l, i) => (
            <li key={i}>{l}</li>
          ))}
        </ul>
      </div>
      <div className="cn-actions">
        {onOpen && (
          <button className="link-btn" onClick={() => { onOpen(); onClose(); }}>
            Open plan
          </button>
        )}
        <button className="link-btn" onClick={onClose} aria-label="Dismiss">
          ✕
        </button>
      </div>
    </div>
  );
}
