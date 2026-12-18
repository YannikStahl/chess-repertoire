import { useEffect, useMemo, useRef, useState } from "react";
import { api } from "../../api.js";
import { Overview, MotifGroups } from "../course/CourseView.jsx";
import { LineList, CourseDrill } from "../course/CourseLines.jsx";
import { buildUnits, defaultOrder, simulate, record, unitStatus, today, addDays, parse, DEFAULT_WEEK, GAPS, LOOK_LABELS, PASS } from "./planner.js";
import "../course/course.css";
import "./plan.css";

const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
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
      setPlan({ version: 1, units: {}, ...p, settings: { week: DEFAULT_WEEK, order: defaultOrder(cs), ...(p.settings || {}) } });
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
  const sim = useMemo(() => (plan && units.length ? simulate({ units, state: plan, week: plan.settings.week, from: t0, spent: spentToday(plan, units, t0) }) : null), [plan, units, t0]);

  if (!courses || !plan) return <div className="loading">Loading study plan…</div>;
  if (!units.length) return <main className="main"><p className="empty games-empty">No course installed yet — the planner needs data/course-white.json and course-black.json.</p></main>;

  function finish(task, score) {
    const total = score.right + score.wrong;
    const acc = total ? score.right / total : 1;
    const next = record(plan, task.unit.id, { kind: task.kind, acc });
    update(next);
    const st = unitStatus(next.units[task.unit.id]);
    setResult({ task, acc, counted: task.kind === "learn" || acc >= PASS, looks: st.looks, nextDue: st.nextDue });
    setSession(null);
  }

  if (session) {
    return (
      <main className="main plan">
        <Session task={session.task} training={training} onGrade={onGrade} onLineDone={onLineDone} onFinish={(score) => finish(session.task, score)} onCancel={() => setSession(null)} />
      </main>
    );
  }

  const todayPlan = sim.days[0] && sim.days[0].date === t0 ? sim.days[0] : null;
  const learnedUnits = units.filter((u) => unitStatus(plan.units[u.id]).looks > 0).length;
  const nextStudy = sim.days.find((d) => d.date > t0);

  return (
    <main className="main plan">
      <header className="plan-head">
        <div>
          <h1>Study plan</h1>
          <p className="muted">
            {units.length} study parts · {learnedUnits} started · {sim.allLearned ? `everything learned by ${fmt(sim.allLearned)}` : "learning continues past the horizon"}
            {sim.eighth ? ` · all 8 looks done around ${parse(sim.eighth).toLocaleDateString(undefined, { month: "long", year: "numeric" })}` : ""}
          </p>
        </div>
        <span className={`save save-${saveState}`}>{saveState === "saved" ? "saved" : saveState === "saving" ? "saving…" : "save failed"}</span>
      </header>

      {result && (
        <section className={`panel plan-result${result.counted ? " ok" : " bad"}`}>
          {result.counted ? (
            <p>✓ {taskLabel(result.task)} done for {result.task.unit.title} ({Math.round(result.acc * 100)}%). That's look {result.looks} of 8{result.nextDue ? ` — next look ${fmt(result.nextDue)} (or the first opening day after)` : ""}.</p>
          ) : (
            <p>✗ {Math.round(result.acc * 100)}% on {result.task.unit.title} — below 80%, so it doesn't count as a look yet. It comes back at your next session.</p>
          )}
          <button className="link-btn" onClick={() => setResult(null)}>dismiss</button>
        </section>
      )}

      <div className="plan-grid">
        <div className="plan-col">
          <section className="panel">
            <h2>Today · {fmt(t0)}</h2>
            {todayPlan ? (
              <>
                {todayPlan.tasks.length === 0 && spentToday(plan, units, t0) > 0 ? (
                  <p>✓ Today's opening session is done. The rest of the day: puzzle rush and games.</p>
                ) : (
                  <>
                    <p className="muted">Opening session: about {todayPlan.used} of {todayPlan.cap} minutes. Reviews first, then new material.</p>
                    <TaskList tasks={todayPlan.tasks} onStart={(task) => { setResult(null); setSession({ task: { ...task, look: unitStatus(plan.units[task.unit.id]).looks + 1 } }); }} />
                  </>
                )}
              </>
            ) : (
              <p>
                No opening work planned today — <strong>puzzle rush and a game or two</strong>.
                {nextStudy ? ` Next opening session: ${fmt(nextStudy.date)} (${nextStudy.tasks.length} task${nextStudy.tasks.length === 1 ? "" : "s"}, ~${nextStudy.used} min).` : ""}
              </p>
            )}
          </section>

          <section className="panel">
            <h2>Next three weeks</h2>
            <Upcoming days={sim.days} week={plan.settings.week} from={t0} />
          </section>

          <Why />
        </div>

        <div className="plan-col">
          <section className="panel">
            <h2>Progress</h2>
            <Progress units={units} plan={plan} />
          </section>
          <Settings plan={plan} courses={courses} onChange={update} />
        </div>
      </div>
    </main>
  );
}

function spentToday(plan, units, t0) {
  let m = 0;
  for (const u of units) for (const a of plan.units[u.id]?.attempts || []) if (a.date === t0) m += a.kind === "learn" ? u.learnMin : u.reviewMin;
  return m;
}

const linesLabel = (u) => `${u.lines.length} lines${u.traps?.length ? ` + ${u.traps.length} ${u.traps.length === 1 ? "trap" : "traps"}` : ""}`;

function TaskList({ tasks, onStart }) {
  if (!tasks.length) return <p className="empty">Nothing due — you're ahead.</p>;
  return (
    <ul className="task-list">
      {tasks.map((t) => (
        <li key={t.unit.id} className={`task ${t.kind}`}>
          <span className="task-kind">{taskLabel(t)}</span>
          <span className="task-title">
            {t.unit.color === "white" ? "♙" : "♟"} {t.unit.title}
            <span className="muted"> · {linesLabel(t.unit)} · ~{t.minutes} min{t.overdue > 0 ? ` · ${t.overdue} day${t.overdue === 1 ? "" : "s"} late` : ""}</span>
          </span>
          {onStart && <button className="tb-btn" onClick={() => onStart(t)}>Start</button>}
        </li>
      ))}
    </ul>
  );
}

function Upcoming({ days, week, from }) {
  const rows = [];
  for (let i = 1; i <= 21; i++) {
    const d = addDays(from, i);
    const plan = days.find((x) => x.date === d);
    rows.push({ d, plan, off: !(week[parse(d).getDay()] > 0) });
  }
  return (
    <ol className="upcoming">
      {rows.map(({ d, plan, off }) => (
        <li key={d} className={off ? "off" : ""}>
          <span className="up-date">{fmt(d)}</span>
          {off || !plan ? (
            <span className="muted">puzzle rush + games</span>
          ) : plan.tasks.length ? (
            <span className="up-tasks">
              {plan.tasks.map((t) => (
                <span key={t.unit.id} className={`up-task ${t.kind}`} title={`${t.unit.title} · ~${t.minutes} min`}>
                  {taskLabel(t)}: {t.unit.color === "white" ? "♙" : "♟"} {shortTitle(t.unit)}
                </span>
              ))}
              <span className="muted"> ~{plan.used} min</span>
            </span>
          ) : (
            <span className="muted">openings: nothing due (free time for games/analysis)</span>
          )}
        </li>
      ))}
    </ol>
  );
}

const shortTitle = (u) => `${u.packet.title.split(":")[0]}${u.parts > 1 ? ` ${u.part}/${u.parts}` : ""}`;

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
      <p className="muted">Minutes of opening study per weekday. Days at 0 are puzzle rush + games days; days under 30 minutes only get reviews.</p>
      <div className="week-row">
        {[1, 2, 3, 4, 5, 6, 0].map((wd) => (
          <label key={wd} className="week-day">
            <span>{DAY_NAMES[wd]}</span>
            <select value={plan.settings.week[wd]} onChange={(e) => { const w = [...plan.settings.week]; w[wd] = +e.target.value; set({ week: w }); }}>
              {[0, 10, 15, 20, 30, 45, 60, 90, 120].map((m) => <option key={m} value={m}>{m ? `${m}′` : "—"}</option>)}
            </select>
          </label>
        ))}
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

function Why() {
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
        With about three opening sessions a week, the planner puts the 8 looks at Anand’s milestones: learn ·{" "}
        {GAPS.map((g, i) => `+${g}d`).join(" · ")} — each look on your next opening day. A review counts at {Math.round(PASS * 100)}% or better;
        below that it comes back next session. After the 8th look: a refresher every six months.
      </p>
    </details>
  );
}

function Session({ task, training, onGrade, onLineDone, onFinish, onCancel }) {
  const u = task.unit;
  const learn = task.kind === "learn";
  const steps = learn ? [...(u.first ? ["Ideas", "Tactics & punish"] : []), "Lines", "Drill"] : ["Drill"];
  const [step, setStep] = useState(0);
  const drill = useMemo(() => [...u.lines, ...(u.traps || [])], [u]);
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
      {cur === "Ideas" && <Overview packet={u.packet} color={u.color} />}
      {cur === "Tactics & punish" && (
        <>
          <MotifGroups groups={u.packet.tactics} color={u.color} empty="No tempting-but-losing moves for your side in this packet." intro="Why the repertoire avoids natural-looking moves:" />
          <MotifGroups groups={u.packet.punish} color={u.color} empty="No common losing moves by the opponent in this packet." intro="Punish the mistake:" />
        </>
      )}
      {cur === "Lines" && <LineList key={u.id} lines={u.lines} color={u.color} training={training} />}
      {cur === "Drill" && <CourseDrill key={u.id} lines={drill} color={u.color} training={training} onGrade={onGrade} onLineDone={onLineDone} onFinish={onFinish} roundKey={`plan:${u.id}:${task.kind}:look${task.look || 1}`} />}
      {step < steps.length - 1 && (
        <button className="add-move session-next" onClick={() => setStep(step + 1)}>Next: {steps[step + 1]} →</button>
      )}
    </div>
  );
}
