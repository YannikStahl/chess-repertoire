import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import CourseView from "./components/course/CourseView.jsx";
import PlanView from "./components/plan/PlanView.jsx";
import { usePracticeCredit, PracticeCreditNote } from "./components/plan/practiceCredit.jsx";
import BoardView from "./components/board/BoardView.jsx";
import { api } from "./api.js";
import { categoryMembership } from "./chess-utils.js";
import { localStore } from "./sync/stores.js";
import { recordPass, importLocalRounds } from "./components/course/lineProgress.js";
import { initSync, syncNow, loadConfig, saveConfig, decodeSetup } from "./sync/sync.js";
import { SyncButton, SyncDialog, useSyncStatus } from "./sync/SyncPanel.jsx";
import { refreshReminder } from "./reminders/push.js";
import "./study.css";

const uiGet = (k, d) => localStorage.getItem(`ui.${k}`) || d;
const uiSet = (k, v) => localStorage.setItem(`ui.${k}`, v);

// A setup link (#setup=…) from the desktop's QR code connects this device.
function takeSetupLink() {
  const m = window.location.hash.match(/setup=([^&]+)/);
  if (!m) return;
  const c = decodeSetup(m[1]);
  if (c) saveConfig({ ...c, device: loadConfig()?.device || "phone" });
  window.history.replaceState(null, "", window.location.pathname + window.location.search);
}
takeSetupLink();
initSync({ store: localStore, canPushContent: false });

// A tap on a study reminder opens the app at ?open=plan: start on the week's plan.
function takeOpenParam() {
  const p = new URLSearchParams(window.location.search);
  const open = p.get("open");
  if (!open) return;
  if (["plan", "course", "board"].includes(open)) uiSet("mode", open);
  p.delete("open");
  window.history.replaceState(null, "", window.location.pathname + (p.toString() ? `?${p}` : "") + window.location.hash);
}
takeOpenParam();

/** The phone app: course and study plan, working offline, synced through GitHub. */
export default function StudyApp() {
  const [connected, setConnected] = useState(!!loadConfig());
  const [mode, setMode] = useState(uiGet("mode", "plan"));
  const [color, setColor] = useState(uiGet("color", "white"));
  const [version, setVersion] = useState(0); // bumped when synced content (lines, course) changes
  const [hasData, setHasData] = useState(!!localStorage.getItem("data:course-white.json"));
  // Both colours' repertoires are kept loaded, so switching colour never shows
  // the other colour's moves (the board would draw them until the next move).
  const [reps, setReps] = useState({});
  const rep = reps[color] || null;
  const [training, setTraining] = useState(null);
  const [setupOpen, setSetupOpen] = useState(false);
  const status = useSyncStatus();
  const [boardKey, setBoardKey] = useState(0);

  // "Open on board" from a course line.
  useEffect(() => {
    const on = (e) => {
      const { color: c, sans, cursor } = e.detail;
      localStorage.setItem(`board.${c}`, JSON.stringify({ sans, cursor: cursor ?? sans.length }));
      setColor(c);
      setMode("board");
      setBoardKey((k) => k + 1);
    };
    window.addEventListener("open-board", on);
    return () => window.removeEventListener("open-board", on);
  }, []);

  useEffect(() => setConnected(status.state !== "off"), [status.state]);
  useEffect(() => uiSet("mode", mode), [mode]);
  useEffect(() => uiSet("color", color), [color]);

  // Keep the reminder subscription current (browsers renew push subscriptions).
  useEffect(() => {
    if (connected) refreshReminder().catch(() => {});
  }, [connected]);

  // Sync on start and whenever the app comes back to the foreground.
  useEffect(() => {
    if (!connected) return;
    const full = () => syncNow().catch(() => {});
    full();
    const onVis = () => document.visibilityState === "visible" && full();
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, [connected]);

  // New data from a sync: progress reloads in place, lines/course remount the views.
  useEffect(() => {
    const on = (e) => {
      const pulled = e.detail.pulled || [];
      if (pulled.includes("training.json")) api.getTraining().then(setTraining);
      if (pulled.some((p) => p.startsWith("course-") || p.startsWith("repertoire-"))) {
        setHasData(!!localStorage.getItem("data:course-white.json"));
        setVersion((v) => v + 1);
      }
    };
    window.addEventListener("data-synced", on);
    return () => window.removeEventListener("data-synced", on);
  }, []);

  useEffect(() => {
    Promise.all([api.getRepertoire("white"), api.getRepertoire("black")]).then(([white, black]) => setReps({ white, black }));
  }, [version]);
  useEffect(() => {
    api.getTraining().then((t) => {
      const imported = importLocalRounds(t);
      if (imported) api.saveTraining(imported).catch(() => {});
      setTraining(imported || t);
    });
  }, []);

  const trainTimer = useRef(null);
  const onGrade = useCallback((key, item) => {
    setTraining((prev) => {
      const next = structuredClone(prev);
      next.items[key] = item;
      clearTimeout(trainTimer.current);
      trainTimer.current = setTimeout(() => api.saveTraining(next).catch(() => {}), 600);
      return next;
    });
  }, []);
  const [lineTick, setLineTick] = useState(0); // finished lines: practice may now count for the study plan
  const onLineDone = useCallback((key, clean, tally) => {
    setLineTick((t) => t + 1);
    setTraining((prev) => {
      const next = structuredClone(prev);
      next.lines = { ...(next.lines || {}), [key]: recordPass(next.lines?.[key], clean, undefined, tally) };
      clearTimeout(trainTimer.current);
      trainTimer.current = setTimeout(() => api.saveTraining(next).catch(() => {}), 600);
      return next;
    });
  }, []);
  // Practice outside the plan view counts for the study plan once it covers a lesson task.
  const [credited, dismissCredit] = usePracticeCredit(training, lineTick, mode !== "plan");
  const categoryMembers = useMemo(() => (rep ? categoryMembership(rep) : new Map()), [rep]);

  let body;
  if (!connected && !hasData) {
    body = (
      <main className="main welcome">
        <div className="welcome-card">
          <div className="welcome-mark">♞</div>
          <h1>Your opening course, on the go</h1>
          <p>Connect this phone to your repertoire: open the desktop app, click <b>Sync</b> in the top bar and scan the QR code under <i>Set up your phone</i>.</p>
          <p className="muted">No desktop nearby? Enter your data repo and a GitHub token instead.</p>
          <button className="btn primary" onClick={() => setSetupOpen(true)}>
            Connect manually
          </button>
        </div>
      </main>
    );
  } else if (!hasData || !training || !rep) {
    body = (
      <div className="loading">
        {status.state === "error" ? (
          <div className="welcome-card">
            <p>Couldn't download your course.</p>
            <p className="muted">{status.error}</p>
            <button className="btn" onClick={() => syncNow().catch(() => {})}>
              Try again
            </button>
          </div>
        ) : (
          "Downloading your course…"
        )}
      </div>
    );
  } else if (mode === "board") {
    body = <BoardView key={`${color}${version}-${boardKey}`} color={color} rep={rep} />;
  } else if (mode === "plan") {
    body = <PlanView key={`plan${version}`} training={training} onGrade={onGrade} onLineDone={onLineDone} />;
  } else {
    body = <CourseView key={`${color}${version}`} color={color} rep={rep} training={training} categoryMembers={categoryMembers} onGrade={onGrade} onLineDone={onLineDone} />;
  }

  return (
    <div className="app study-app">
      <header className="topbar study-top">
        <h1>♞</h1>
        <div className="seg">
          {[
            ["plan", "Week"],
            ["course", "Course"],
            ["board", "Board"],
          ].map(([m, label]) => (
            <button key={m} className={mode === m ? "on" : ""} onClick={() => setMode(m)}>
              {label}
            </button>
          ))}
        </div>
        {mode !== "plan" && (
          <div className="seg">
            {["white", "black"].map((c) => (
              <button key={c} className={color === c ? "on" : ""} onClick={() => setColor(c)} title={c}>
                {c === "white" ? "♙" : "♟"}
              </button>
            ))}
          </div>
        )}
        <div className="topbar-right">
          <SyncButton compact />
        </div>
      </header>
      {body}
      {setupOpen && <SyncDialog onClose={() => setSetupOpen(false)} />}
      {credited && mode !== "plan" && <PracticeCreditNote credited={credited} onClose={dismissCredit} onOpen={() => setMode("plan")} />}
    </div>
  );
}
