import { useEffect, useMemo, useRef, useState } from "react";
import { api, STANDALONE } from "../../api.js";
import RemindersCard from "../../reminders/RemindersCard.jsx";
import { Overview, MotifGroups } from "../course/CourseView.jsx";
import { LineList, CourseDrill } from "../course/CourseLines.jsx";
import { packetSections, sectionRank, sectionNamer, groupsFor } from "../course/sections.js";
import { buildUnits, record, unitStatus, today, addDays, parse, GAPS, LOOK_LABELS, PASS, planSettings, projectLessons, nextLesson, openLesson, lessonStatus, lessonLog, startLesson, closeLesson, gapLabel, LESSON_CHOICES, MINUTE_CHOICES, creditPractice, unitShortTitle } from "./planner.js";
import { creditLines } from "./practiceCredit.jsx";
import "../course/course.css";
import "./plan.css";

const fmt = (s) => parse(s).toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" });
const taskLabel = (t) => (t.kind === "learn" ? "Learn" : t.kind === "refresh" ? "Refresher" : `Look ${t.look}/8`);

/**
 * Study planner: which course part to learn or repeat on which day, following
 * the 8-look schedule (see planner.js), and running the session itself.
 */
export default function PlanView({ training, onGrade, onLineDone }) {
  const [courses, setCourses] = useState(null);
  const [plan, setPlan] = useState(null);
  const [session, setSession] = useState(null); // { task }
  const [result, setResult] = useState(null);
  const [credited, setCredited] = useState(null); // practice outside a session that counted (creditPractice)
  const [saveState, setSaveState] = useState("saved");

  // Sessions logged on another device arrive through sync: reload the plan,
  // unless a session is running here (it saves on top of the merged plan anyway).
  const [reload, setReload] = useState(0);
  const inSession = useRef(false);
  inSession.current = !!session;
  useEffect(() => {
    const on = (e) => {
      if ((e.detail.pulled || []).includes("study-plan.json") && !inSession.current) setReload((r) => r + 1);
    };
    window.addEventListener("data-synced", on);
    return () => window.removeEventListener("data-synced", on);
  }, []);

  useEffect(() => {
    Promise.all([api.getCourse("white"), api.getCourse("black"), api.getStudyPlan()]).then(([w, b, p]) => {
      const cs = { white: w, black: b };
      setCourses(cs);
      setPlan({ version: 1, units: {}, ...p, settings: planSettings(p.settings, cs) });
    });
  }, [reload]);

  const saveTimer = useRef(null);
  function update(next) {
    setPlan(next);
    setSaveState("saving");
    clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => api.saveStudyPlan(next).then(() => setSaveState("saved")).catch(() => setSaveState("error")), 500);
  }

  const units = useMemo(() => (courses && plan ? buildUnits(courses, plan.settings.order) : []), [courses, plan]);
  const t0 = today();
  const ids = useMemo(() => new Set(units.map((u) => u.id)), [units]);
  const open = plan ? openLesson(plan, t0) : null;
  // The lesson in progress, task by task (done or not).
  const openTasks = useMemo(() => {
    if (!open) return [];
    const st = lessonStatus(plan, open, ids);
    return open.tasks.map((t, i) => ({ ...t, unit: units.find((u) => u.id === t.unit), done: st.done[i] })).filter((t) => t.unit);
  }, [plan, open, units, ids]);
  const proj = useMemo(
    () => (plan && units.length ? projectLessons({ units, state: plan, settings: plan.settings, from: t0, pending: openTasks.filter((t) => !t.done) }) : null),
    [plan, units, t0, openTasks],
  );
  const now = useMemo(() => (plan && units.length ? nextLesson({ units, state: plan, settings: plan.settings, date: t0 }) : null), [plan, units, t0]);

  // Lines played in the Course tab, a session left before its end, another device:
  // once they cover a task, it's done (never during a session — it records itself).
  useEffect(() => {
    if (!plan || !units.length || !training || session) return;
    const r = creditPractice({ units, state: plan, settings: plan.settings, training, date: t0 });
    if (!r.credited.length) return;
    update(r.state);
    setCredited((c) => [...(c || []), ...r.credited]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [plan, units, training, session, t0]);

  if (!courses || !plan) return <div className="loading">Loading study plan…</div>;
  if (!units.length) return <main className="main"><p className="empty games-empty">No course installed yet — the planner needs data/course-white.json and course-black.json.</p></main>;

  const N = plan.settings.lessons;
  const sunday = addDays(proj.monday, 6);
  const doneThisWeek = lessonLog(plan).filter((x) => x.date >= proj.monday && x.date <= sunday);

  function start(task) {
    setResult(null);
    let state = plan;
    let lessonId = open?.id;
    if (!open) {
      const r = startLesson(plan, now.tasks, t0);
      state = r.state;
      lessonId = r.lesson.id;
      update(state);
    }
    setSession({ lesson: lessonId, task: { ...task, look: unitStatus(state.units[task.unit.id]).looks + 1 } });
  }

  function finish(task, lessonId, score) {
    const total = score.right + score.wrong;
    const acc = total ? score.right / total : 1;
    const next = record(plan, task.unit.id, { kind: task.kind, acc, lesson: lessonId });
    update(next);
    const st = unitStatus(next.units[task.unit.id]);
    const lesson = (next.lessons || []).find((l) => l.id === lessonId);
    const lessonDone = lesson ? lessonStatus(next, lesson, ids).finished : false;
    setResult({ task, acc, counted: task.kind === "learn" || acc >= PASS, looks: st.looks, nextDue: st.nextDue, lessonDone });
    setSession(null);
  }

  if (session) {
    return (
      <main className="main plan">
        <Session task={session.task} training={training} onGrade={onGrade} onLineDone={onLineDone} onFinish={(score) => finish(session.task, session.lesson, score)} onCancel={() => setSession(null)} />
      </main>
    );
  }

  const learnedUnits = units.filter((u) => unitStatus(plan.units[u.id]).looks > 0).length;
  const weekAhead = proj.lessons.filter((l) => l.week === proj.monday);
  const extra = !open && doneThisWeek.length >= N;
  const firstAhead = weekAhead[0];
  // Without a lesson in progress, the first lesson ahead is the "next lesson" shown with its tasks.
  const later = open ? weekAhead : weekAhead.slice(1);
  const nextWithTasks = proj.lessons.find((l) => l.tasks.length);

  return (
    <main className="main plan">
      <header className="plan-head">
        <div>
          <h1>Study plan</h1>
          <p className="muted">
            {units.length} study parts · {learnedUnits} started · {N} lessons a week of ~{plan.settings.minutes} min ·{" "}
            {proj.allLearned ? `everything learned by ${fmt(proj.allLearned)}` : "learning continues past the horizon"}
            {proj.eighth ? ` · all 8 looks done around ${parse(proj.eighth).toLocaleDateString(undefined, { month: "long", year: "numeric" })}` : ""}
          </p>
        </div>
        <span className={`save save-${saveState}`}>{saveState === "saved" ? "saved" : saveState === "saving" ? "saving…" : "save failed"}</span>
      </header>

      {credited && (
        <section className="panel plan-result ok plan-credit">
          <div>
            <p>
              <b>Recognized from your practice{credited.some((c) => c.lessonDone) ? " — lesson complete ✓" : ""}</b>
            </p>
            <ul>
              {creditLines(credited).map((l, i) => (
                <li key={i}>{l}</li>
              ))}
            </ul>
            <p className="muted">You played every line of {credited.length === 1 ? "this part" : "these parts"} outside a lesson session, so {credited.length === 1 ? "it counts" : "they count"} for the plan.</p>
          </div>
          <button className="link-btn" onClick={() => setCredited(null)}>dismiss</button>
        </section>
      )}

      {result && (
        <section className={`panel plan-result${result.counted ? " ok" : " bad"}`}>
          {result.counted ? (
            <p>✓ {taskLabel(result.task)} done for {result.task.unit.title} ({Math.round(result.acc * 100)}%). That's look {result.looks} of 8{result.nextDue ? ` — the next look is due ${fmt(result.nextDue)}` : ""}.{result.lessonDone ? " Lesson complete." : ""}</p>
          ) : (
            <p>✗ {Math.round(result.acc * 100)}% on {result.task.unit.title} — below 80%, so it doesn't count as a look yet. It comes back in your next lesson.{result.lessonDone ? " Lesson complete." : ""}</p>
          )}
          <button className="link-btn" onClick={() => setResult(null)}>dismiss</button>
        </section>
      )}

      <div className="plan-grid">
        <div className="plan-col">
          <section className="panel">
            <div className="week-head">
              <h2>This week · {fmtShort(proj.monday)} – {fmtShort(sunday)}</h2>
              <span className="lesson-dots" title={`${doneThisWeek.length} of ${N} lessons done`}>
                {Array.from({ length: Math.max(N, doneThisWeek.length) }, (_, i) => <i key={i} className={i < doneThisWeek.length ? "on" : ""} />)}
                <b>{doneThisWeek.length}/{N}</b>
              </span>
            </div>

            {doneThisWeek.length > 0 && (
              <ul className="lesson-done">
                {doneThisWeek.map((x, i) => (
                  <li key={i}>
                    <span className="ld-mark">✓</span> {fmtDay(x.date)} · {x.lesson ? lessonSummary(x.lesson, units) : x.tasks?.length ? lessonSummary(x, units) : "study session"}
                    {(x.lesson ? x.lesson.auto : x.tasks?.some((t) => t.auto)) && <span className="muted"> · from your practice</span>}
                    {open && x.lesson?.id === open.id && <span className="muted"> (in progress)</span>}
                  </li>
                ))}
              </ul>
            )}

            {open ? (
              <div className="lesson-card">
                <h3>Lesson in progress{open.date < t0 ? ` · started ${fmtDay(open.date)}` : ""}</h3>
                <TaskList tasks={openTasks} onStart={start} />
                {openTasks.some((t) => t.done) && (
                  <button className="link-btn" onClick={() => update(closeLesson(plan, open.id))}>
                    End this lesson here — what's left comes back in the next one
                  </button>
                )}
              </div>
            ) : now.tasks.length ? (
              <div className={`lesson-card${extra ? " extra" : ""}`}>
                <h3>{extra ? `This week's ${N} lessons are done ✓ — an extra lesson, if you like` : `Lesson ${doneThisWeek.length + 1} of ${N}`}</h3>
                {!extra && firstAhead && firstAhead.date > t0 && (
                  <p className="muted">
                    Suggested {fmtDay(firstAhead.date)}, but start whenever you like
                    {proj.hadToday ? " — after today's lesson, one now brings new material only (its reviews are due from tomorrow)" : " — reviews that aren't due yet then wait for the lesson after"}.
                  </p>
                )}
                <p className="muted">About {now.used} of {plan.settings.minutes} minutes. Reviews first, then new material.</p>
                <TaskList tasks={now.tasks} onStart={start} />
              </div>
            ) : (
              <p>
                {extra ? `✓ This week's ${N} lessons are done. ` : "Nothing due right now — you're ahead. "}
                {nextWithTasks ? `Next lesson ${fmtDay(nextWithTasks.date)}: ${lessonSummary(nextWithTasks, units)} (~${nextWithTasks.used} min).` : ""}
              </p>
            )}

            {later.length > 0 && (
              <>
                <h3 className="mt">Later this week</h3>
                <ol className="upcoming">
                  {later.map((l, i) => (
                    <li key={i}>
                      <span className="up-date">Lesson {doneThisWeek.length + (open ? 0 : 1) + i + 1} · {l.date === t0 ? "today" : `~${fmtDay(l.date)}`}</span>
                      <LessonTasks lesson={l} />
                    </li>
                  ))}
                </ol>
              </>
            )}
          </section>

          <section className="panel">
            <h2>Coming weeks</h2>
            <Weeks lessons={proj.lessons} from={proj.monday} />
          </section>

          <Why lessons={N} />
        </div>

        <div className="plan-col">
          <section className="panel">
            <h2>Progress</h2>
            <Progress units={units} plan={plan} />
          </section>
          {STANDALONE && <RemindersCard lessons={N} />}
          <Settings plan={plan} courses={courses} onChange={update} />
        </div>
      </div>
    </main>
  );
}

const fmtShort = (s) => parse(s).toLocaleDateString(undefined, { day: "numeric", month: "short" });
const fmtDay = (s) => (s === today() ? "today" : parse(s).toLocaleDateString(undefined, { weekday: "short", day: "numeric" }));
const lessonSummary = (lesson, units) =>
  lesson.tasks
    .map((t) => {
      const u = typeof t.unit === "string" ? units.find((x) => x.id === t.unit) : t.unit;
      return u ? `${taskLabel(t)} · ${shortTitle(u)}` : null;
    })
    .filter(Boolean)
    .join(", ") || "nothing due";

const linesLabel = (u) => `${u.lines.length} lines${u.traps?.length ? ` + ${u.traps.length} ${u.traps.length === 1 ? "trap" : "traps"}` : ""}`;

function TaskList({ tasks, onStart }) {
  if (!tasks.length) return <p className="empty">Nothing due — you're ahead.</p>;
  return (
    <ul className="task-list">
      {tasks.map((t) => (
        <li key={t.unit.id} className={`task kind-${t.kind}${t.done ? " done" : ""}`}>
          <span className="task-kind">{taskLabel(t)}</span>
          <span className="task-title">
            {t.unit.color === "white" ? "♙" : "♟"} {t.unit.title}
            <span className="muted"> · {linesLabel(t.unit)} · ~{t.minutes} min{t.overdue > 0 ? ` · due ${t.overdue} day${t.overdue === 1 ? "" : "s"} ago` : ""}</span>
          </span>
          {t.done ? <span className="task-done">✓ done</span> : onStart && <button className="tb-btn" onClick={() => onStart(t)}>Start</button>}
        </li>
      ))}
    </ul>
  );
}

function LessonTasks({ lesson }) {
  if (!lesson.tasks.length) return <span className="muted">nothing due — free time for games or analysis</span>;
  return (
    <span className="up-tasks">
      {lesson.tasks.map((t) => (
        <span key={t.unit.id} className={`up-task kind-${t.kind}`} title={`${t.unit.title} · ~${t.minutes} min`}>
          {taskLabel(t)}: {t.unit.color === "white" ? "♙" : "♟"} {shortTitle(t.unit)}
        </span>
      ))}
      <span className="muted"> ~{lesson.used} min</span>
    </span>
  );
}

/** The next weeks: their lessons and what each one holds. */
function Weeks({ lessons, from }) {
  const weeks = [1, 2, 3].map((w) => {
    const monday = addDays(from, 7 * w);
    return { monday, lessons: lessons.filter((l) => l.week === monday) };
  });
  return (
    <ol className="upcoming weeks">
      {weeks.map(({ monday, lessons: ls }) => (
        <li key={monday}>
          <span className="up-date">Week of {parse(monday).toLocaleDateString(undefined, { day: "numeric", month: "short" })}</span>
          <ol className="week-lessons">
            {ls.map((l, i) => (
              <li key={i}>
                <span className="wl-n">{i + 1}</span>
                <LessonTasks lesson={l} />
              </li>
            ))}
          </ol>
        </li>
      ))}
    </ol>
  );
}

const shortTitle = unitShortTitle;

function Progress({ units, plan }) {
  return (
    <table className="ins-table progress-table">
      <thead>
        <tr><th>Part</th><th>Looks</th><th>Next</th><th>Last</th></tr>
      </thead>
      <tbody>
        {units.map((u) => {
          const s = unitStatus(plan.units[u.id]);
          return (
            <tr key={u.id}>
              <td>{u.color === "white" ? "♙" : "♟"} {u.title} <span className="muted">({u.lines.length})</span></td>
              <td className="looks" title={LOOK_LABELS.map((l, i) => `${i + 1}: ${l}`).join(" · ")}>
                {Array.from({ length: 8 }, (_, i) => <span key={i} className={i < s.looks ? "dot on" : "dot"} />)}
              </td>
              <td>{s.nextDue ? (s.nextDue <= today() ? <strong>due</strong> : fmt(s.nextDue)) : <span className="muted">new</span>}</td>
              <td className="muted">{s.lastAcc != null ? `${Math.round(s.lastAcc * 100)}%` : ""}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

function Settings({ plan, courses, onChange }) {
  const set = (patch) => onChange({ ...plan, settings: { ...plan.settings, ...patch, updated: new Date().toISOString() } });
  const order = plan.settings.order;
  const title = (k) => { const [c, id] = k.split(":"); return `${c === "white" ? "♙" : "♟"} ${courses[c].packets.find((p) => p.id === id)?.title || id}`; };
  function move(i, d) {
    const o = [...order];
    [o[i], o[i + d]] = [o[i + d], o[i]];
    set({ order: o });
  }
  return (
    <section className="panel">
      <h2>Your week</h2>
      <p className="muted">
        Lessons aren't tied to days: do them whenever it suits you. The plan suggests one about every {gapLabel(plan.settings.lessons)} and adapts to the days
        you actually study — the review gaps count from those. Lessons under 30 minutes only get reviews.
      </p>
      <div className="week-row">
        <label className="week-day">
          <span>Lessons per week</span>
          <select value={plan.settings.lessons} onChange={(e) => set({ lessons: +e.target.value })}>
            {LESSON_CHOICES.map((n) => <option key={n} value={n}>{n}</option>)}
          </select>
        </label>
        <label className="week-day">
          <span>Minutes per lesson</span>
          <select value={plan.settings.minutes} onChange={(e) => set({ minutes: +e.target.value })}>
            {MINUTE_CHOICES.map((m) => <option key={m} value={m}>{m}′</option>)}
          </select>
        </label>
      </div>
      <h2 className="mt">Order of new material</h2>
      <ol className="order-list">
        {order.map((k, i) => (
          <li key={k}>
            <span>{title(k)}</span>
            <span>
              <button className="link-btn" disabled={i === 0} onClick={() => move(i, -1)}>↑</button>{" "}
              <button className="link-btn" disabled={i === order.length - 1} onClick={() => move(i, 1)}>↓</button>
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}

function Why({ lessons }) {
  return (
    <details className="panel why">
      <summary>Why 8 looks, and why these gaps?</summary>
      <p>
        Viswanathan Anand (<em>Mind Master</em>, 2019): look at a position, leave it for a day, look again, skip three days, look again —
        “by the eighth time you’ve looked at it, your brain has already encoded the memory”. Then revise a month later, again after three
        more months, and by the end of the year it has “set up camp in your brain”.
      </p>
      <p>
        Memory research agrees on the shape: the best gap between reviews grows with how long you want to remember (Cepeda et al. 2008 —
        roughly 20–40% of a one-week horizon, 5–10% of a one-year horizon), and classic spaced-repetition schedules expand the same way.
      </p>
      <p>
        With {lessons} lesson{lessons === 1 ? "" : "s"} a week, the planner puts the 8 looks at Anand’s milestones: learn ·{" "}
        {GAPS.map((g) => `+${g}d`).join(" · ")} — each look in your first lesson after its gap, whichever day that is. A review counts at{" "}
        {Math.round(PASS * 100)}% or better; below that it comes back in the next lesson. After the 8th look: a refresher every six months.
      </p>
    </details>
  );
}

function Session({ task, training, onGrade, onLineDone, onFinish, onCancel }) {
  const u = task.unit;
  const learn = task.kind === "learn";
  const steps = learn ? [...((u.concepts ?? u.first) ? ["Ideas", "Tactics & punish"] : []), "Lines", "Drill"] : ["Drill"];
  const [step, setStep] = useState(0);
  const drill = useMemo(() => [...u.lines, ...(u.traps || [])], [u]);
  // A part made of sections (the French, the Caro-Kann, …): their ideas and examples, lines grouped by section.
  const secs = useMemo(() => (u.sections ? packetSections(u.packet).filter((s) => u.sections.includes(s.id)) : []), [u]);
  const rank = useMemo(() => sectionRank(u.packet), [u]);
  const sectionName = useMemo(() => (secs.length > 1 ? sectionNamer(u.packet) : null), [u, secs]);
  const cur = steps[step];
  return (
    <div className="session">
      <header className="session-head">
        <div>
          <span className="task-kind">{taskLabel(task)}</span>
          <h1>{u.color === "white" ? "♙" : "♟"} {u.title}</h1>
          <p className="muted">{linesLabel(u)} · ~{task.minutes} min{learn ? " · finish with the drill to log look 1" : " · ≥ 80% counts as a look"}</p>
        </div>
        <button className="tb-btn" onClick={onCancel}>✕ Leave session</button>
      </header>
      {steps.length > 1 && (
        <nav className="ctabs">
          {steps.map((s, i) => (
            <button key={s} className={i === step ? "on" : ""} onClick={() => setStep(i)}>
              <span className="ctab-n">{i + 1}</span>
              {s}
            </button>
          ))}
        </nav>
      )}
      {cur === "Ideas" && <Overview packet={u.packet} color={u.color} sections={u.sections} />}
      {cur === "Tactics & punish" && (
        <>
          <MotifGroups groups={groupsFor(u.packet, u.packet.tactics, u.sections)} color={u.color} empty={`No tempting-but-losing moves for your side in ${u.sections ? "these sections" : "this packet"}.`} intro="Why the repertoire avoids natural-looking moves:" />
          <MotifGroups groups={groupsFor(u.packet, u.packet.punish, u.sections)} color={u.color} empty={`No common losing moves by the opponent in ${u.sections ? "these sections" : "this packet"}.`} intro="Punish the mistake:" />
        </>
      )}
      {cur === "Lines" && <LineList key={u.id} lines={u.lines} color={u.color} training={training} sections={secs.length > 1 ? secs : null} />}
      {cur === "Drill" && <CourseDrill key={u.id} lines={drill} color={u.color} training={training} onGrade={onGrade} onLineDone={onLineDone} onFinish={onFinish} learning={task.kind === "learn"} rank={rank} sectionName={sectionName} roundKey={`plan:${u.id}:${task.kind}:look${task.look || 1}`} />}
      {step < steps.length - 1 && (
        <button className="add-move session-next" onClick={() => setStep(step + 1)}>Next: {steps[step + 1]} →</button>
      )}
    </div>
  );
}
