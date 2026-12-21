import { useEffect, useMemo, useState } from "react";
import { api, STANDALONE } from "../../api.js";
import { syncNow } from "../../sync/sync.js";
import { planCourseUpdate, describeUpdate } from "./courseUpdate.js";
import { buildUnits, unitStatus, today, parse, GAPS } from "../plan/planner.js";
import Drill from "../Drill.jsx";
import { ExampleBoard, Puzzle } from "./CourseBoards.jsx";
import { LineList, CourseDrill } from "./CourseLines.jsx";
import { packetProgress } from "./lineProgress.js";
import { packetTraps } from "./traps.js";
import { packetSections, sectionRank, sectionNamer, systemsFor, groupsFor } from "./sections.js";
import "./course.css";

const FAMILIES = {
  b: { name: "Sicilian", sub: "against 1.e4", mark: "♞" },
  k: { name: "King's Indian", sub: "against 1.d4 · 1.Nf3 · 1.c4", mark: "♝" },
  w: { name: "1.e4", sub: "Sicilian · French · Caro-Kann · 1…e5 · Scandinavian", mark: "♘" },
};
const OTHER = { name: "Other packets", sub: "", mark: "♟" };
const familyOf = (p) => FAMILIES[p.id.split("-")[0]] || OTHER;

const exampleCount = (groups) => (groups || []).reduce((n, g) => n + g.examples.length, 0);

// Drill material of a packet: its lines plus the punish-the-mistake trap lines.
const drillCache = new WeakMap();
export function drillLines(packet) {
  if (!drillCache.has(packet)) drillCache.set(packet, [...packet.lines, ...packetTraps(packet)]);
  return drillCache.get(packet);
}

// Lines gone through / learned (played all right) / current repetition, over the drill lines (lines + traps).
const progress = (packet, color, training) => packetProgress(training, color, drillLines(packet));
// The bar: lines gone through until all are; then (green) how far into the current repetition you are.
const barOf = (s) => (s.repeating ? s.repeated / s.total : s.total ? s.through / s.total : 0);
const progressLabel = (s) => (s.repeating ? `repetition ${s.stage}: ${s.repeated}/${s.total}` : `${s.through}/${s.total} gone through`);

// When to study a packet is decided by the study plan (8 looks per part), not
// per position: this is the packet's state in the plan.
const LOOKS = GAPS.length + 1;
function planStatus(course, color, plan) {
  if (!course?.packets?.length) return {};
  const units = buildUnits({ [color]: course }, course.packets.map((p) => `${color}:${p.id}`));
  const t0 = today();
  const out = {};
  for (const p of course.packets) {
    const parts = units.filter((u) => u.packet.id === p.id).map((u) => unitStatus(plan?.units?.[u.id]));
    const started = parts.filter((x) => x.looks > 0);
    const next = started.map((x) => x.nextDue).filter(Boolean).sort()[0] || null;
    out[p.id] = {
      parts: parts.length,
      started: started.length,
      looks: started.length ? Math.min(...started.map((x) => x.looks)) : 0,
      next,
      today: !!next && next <= t0,
    };
  }
  return out;
}
const fmtDay = (iso) => parse(iso).toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" });
const planLabel = (ps) =>
  !ps?.started ? "not started" : `${ps.parts > 1 ? `${ps.started}/${ps.parts} parts · ` : ""}look ${Math.min(ps.looks, LOOKS)}/${LOOKS}`;

function Ring({ value, rep = false, size = 38 }) {
  const r = 15;
  const c = 2 * Math.PI * r;
  const v = Math.max(0, Math.min(1, value));
  return (
    <svg className={`ring${v >= 1 ? " full" : ""}${rep ? " rep" : ""}`} viewBox="0 0 36 36" width={size} height={size} aria-hidden="true">
      <circle className="ring-bg" cx="18" cy="18" r={r} />
      {v > 0 && <circle className="ring-fg" cx="18" cy="18" r={r} strokeDasharray={`${c * v} ${c}`} transform="rotate(-90 18 18)" />}
      <text x="18" y="18" dy="0.36em" textAnchor="middle">
        {v >= 1 ? "✓" : `${Math.round(v * 100)}%`}
      </text>
    </svg>
  );
}

/**
 * The opening course: packets of related lines, each with an overview of the
 * ideas, the tactics behind the moves, how to punish natural mistakes, the
 * lines themselves and a drill. "Free drill" keeps the old label-based drill.
 */
export default function CourseView({ color, rep, training, categoryMembers, onGrade, onLineDone }) {
  const [course, setCourse] = useState(null);
  const [packetId, setPacketId] = useState(null);
  const [section, setSection] = useState(null); // a section of the packet (the French, …); null = all of it
  const [tab, setTab] = useState("overview");

  useEffect(() => {
    setCourse(null);
    setPacketId(null);
    api.getCourse(color).then(setCourse).catch(() => setCourse({ exists: false }));
  }, [color]);

  const packets = course?.packets || [];
  const stats = useMemo(() => Object.fromEntries(packets.map((p) => [p.id, progress(p, color, training)])), [packets, color, training]);
  const [plan, setPlan] = useState(null);
  useEffect(() => {
    api.getStudyPlan().then(setPlan).catch(() => setPlan(null));
  }, [color]);
  const planned = useMemo(() => planStatus(course, color, plan), [course, color, plan]);
  const packet = packets.find((p) => p.id === packetId) || null;
  // The open packet's sections with their progress.
  const sections = useMemo(() => (packet ? packetSections(packet).map((s) => ({ s, st: packetProgress(training, color, s.drill) })) : []), [packet, training, color]);

  useEffect(() => {
    if (packets.length && !packetId) setPacketId(packets[0].id);
  }, [packets, packetId]);

  // Desktop: does the course still match the repertoire (after edits in the editor)?
  const update = useMemo(
    () => (!STANDALONE && course?.packets?.length && rep?.positions && (rep.color || color) === color ? planCourseUpdate(course, rep, color) : null),
    [course, rep, color],
  );
  const [updating, setUpdating] = useState(false);
  async function applyUpdate() {
    setUpdating(true);
    try {
      await api.saveCourse(color, update.course);
      setCourse(update.course);
      syncNow().catch(() => {});
    } finally {
      setUpdating(false);
    }
  }

  if (!course) return <div className="loading">Loading course…</div>;

  const totals = packets.reduce(
    (a, p) => ({ lines: a.lines + p.lines.length, learned: a.learned + stats[p.id].learned, through: a.through + stats[p.id].through, total: a.total + stats[p.id].total, started: a.started + (planned[p.id]?.started ? 1 : 0) }),
    { lines: 0, learned: 0, through: 0, total: 0, started: 0 },
  );
  const families = [];
  packets.forEach((p, i) => {
    const f = familyOf(p);
    if (!families.length || families.at(-1).f !== f) families.push({ f, items: [] });
    families.at(-1).items.push({ p, i });
  });

  function choose(id, sec = null) {
    if (id !== packetId) setTab("overview");
    setPacketId(id);
    setSection(sec);
  }

  return (
    <main className="main course">
      <aside className="course-side">
        <div className="cs-card">
          <h2>{color === "white" ? "♙ White course" : "♟ Black course"}</h2>
          {course.exists === false ? (
            <p className="empty">No course file yet for {color}.</p>
          ) : (
            <>
              <p className="muted">
                {packets.length} packets · {totals.lines} lines · {totals.started ? `${totals.started} started` : "none started yet"}
              </p>
              <div className="bar">
                <span style={{ width: `${totals.total ? (totals.through / totals.total) * 100 : 0}%` }} />
              </div>
              <p className="muted">
                {totals.through} of {totals.total} lines gone through · {totals.learned} learned
              </p>
            </>
          )}
        </div>
        {families.map(({ f, items }) => (
          <div key={f.name} className="pk-family">
            <div className="pk-family-head">
              <span>{f.name}</span>
              <small>{f.sub}</small>
            </div>
            <ul className="packet-list">
              {items.map(({ p, i }) => {
                const s = stats[p.id];
                return (
                  <li key={p.id}>
                    <button className={`packet-item${p.id === packetId ? " on" : ""}`} onClick={() => choose(p.id)}>
                      <Ring value={barOf(s)} rep={s.repeating} />
                      <span className="pk-body">
                        <span className="pk-title">{p.title}</span>
                        <span className="pk-meta">
                          <span>
                            {progressLabel(s)} · {planLabel(planned[p.id])}
                          </span>
                          {planned[p.id]?.today && <span className="tag due">review due</span>}
                        </span>
                      </span>
                    </button>
                    {p.id === packetId && sections.length > 0 && (
                      <ul className="sec-list">
                        {sections.map(({ s: x, st }) => (
                          <li key={x.id}>
                            <button className={`sec-row${section === x.id ? " on" : ""}`} onClick={() => choose(p.id, section === x.id ? null : x.id)} title={x.note}>
                              <span>{x.name}</span>
                              <small>{st.repeating ? `rep. ${st.stage}: ${st.repeated}/${st.total}` : `${st.through}/${st.total}`}</small>
                              <span className={`bar${st.repeating ? " rep" : ""}`}>
                                <span style={{ width: `${barOf(st) * 100}%` }} />
                              </span>
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
        <button className={`packet-item free${packetId === "__free" ? " on" : ""}`} onClick={() => setPacketId("__free")}>
          <span className="free-icon">↻</span>
          <span className="pk-body">
            <span className="pk-title">Free drill</span>
            <span className="pk-meta">the whole repertoire by label</span>
          </span>
        </button>
      </aside>

      <section className="course-main">
        {update?.changed && (
          <div className="update-banner">
            <span className="ub-icon">✎</span>
            <span>
              Your repertoire changed since this course was built: <b>{describeUpdate(update.summary)}</b>. New lines go to the packet they're closest to; lines you removed leave the course.
            </span>
            <button className="btn" onClick={applyUpdate} disabled={updating}>
              {updating ? "Updating…" : "Update course"}
            </button>
          </div>
        )}
        {packetId === "__free" ? (
          <Drill key={color} rep={rep} training={training} categoryMembers={categoryMembers} onGrade={onGrade} />
        ) : packet ? (
          <PacketPage
            key={packet.id}
            packet={packet}
            index={packets.indexOf(packet)}
            count={packets.length}
            color={color}
            stats={stats[packet.id]}
            planned={planned[packet.id]}
            sections={sections}
            section={section}
            setSection={setSection}
            tab={tab}
            setTab={setTab}
            training={training}
            onGrade={onGrade}
            onLineDone={onLineDone}
          />
        ) : (
          <p className="empty">Pick a packet.</p>
        )}
      </section>
    </main>
  );
}

function PacketPage({ packet, index, count, color, stats: s, planned: ps, sections, section, setSection, tab, setTab, training, onGrade, onLineDone }) {
  const cur = sections.find((x) => x.s.id === section)?.s || null; // the chosen section, or the whole packet
  const only = cur ? [cur.id] : null;
  const tactics = useMemo(() => groupsFor(packet, packet.tactics, only), [packet, section]); // eslint-disable-line react-hooks/exhaustive-deps
  const punish = useMemo(() => groupsFor(packet, packet.punish, only), [packet, section]); // eslint-disable-line react-hooks/exhaustive-deps
  const rank = useMemo(() => sectionRank(packet), [packet]);
  const namer = useMemo(() => (sections.length ? sectionNamer(packet) : null), [packet, sections.length]);
  const nTactics = exampleCount(tactics);
  const nPunish = exampleCount(punish);
  const nTraps = drillLines(packet).length - packet.lines.length;
  const scopeLines = cur ? cur.lines.length : packet.lines.length;
  const scopeTraps = cur ? cur.traps.length : nTraps;
  const where = cur ? "this section" : "these lines";
  const pct = Math.round(barOf(s) * 100);
  const tabs = [
    ["overview", "Overview", null],
    ["tactics", "Tactics", nTactics],
    ["punish", "Punish the mistake", nPunish],
    ["lines", "Lines", scopeLines],
    ["drill", "Drill", null],
  ];
  const f = familyOf(packet);
  return (
    <>
      <header className="course-hero" data-mark={f.mark}>
        <div className="hero-kicker">
          {f.name} · packet {index + 1} of {count}
        </div>
        <h1>{packet.title}</h1>
        <div className="hero-stats">
          <div className={`hstat${s.repeating ? " rep" : ""}`}>
            <b>{s.repeating ? `${s.repeated}/${s.total}` : `${s.through}/${s.total}`}</b>
            <span>{s.repeating ? `lines in repetition ${s.stage}` : "lines gone through"}</span>
          </div>
          <div className="hstat">
            <b>{s.learned}</b>
            <span>learned (all moves right)</span>
          </div>
          <div className={`hstat${ps?.today ? " due" : ""}`}>
            <b>{ps?.started ? `${Math.min(ps.looks, LOOKS)}/${LOOKS}` : "—"}</b>
            <span>
              {!ps?.started
                ? "not started — the study plan schedules it"
                : `looks${ps.parts > 1 ? ` (${ps.started}/${ps.parts} parts started)` : ""} · ${ps.today ? "review due" : ps.next ? `next ${fmtDay(ps.next)}` : ""}`}
            </span>
          </div>
          <div className="hstat">
            <b>{nTactics}</b>
            <span>tactics</span>
          </div>
          <div className="hstat">
            <b>{nPunish}</b>
            <span>mistakes to punish</span>
          </div>
        </div>
        <div className={`bar hero-bar${s.repeating ? " rep" : ""}`} title={s.repeating ? `Repetition ${s.stage}: ${s.repeated} of ${s.total} lines repeated` : `${s.through} of ${s.total} lines gone through`}>
          <span style={{ width: `${pct}%` }} />
        </div>
      </header>
      {sections.length > 0 && (
        <div className="sec-wrap">
          <nav className="sec-bar" aria-label="Sections">
            <button className={`sec-chip all${cur ? "" : " on"}`} onClick={() => setSection(null)}>
              <b>All sections</b>
              <small>{packet.lines.length} lines</small>
            </button>
            {sections.map(({ s: x, st }) => (
              <button key={x.id} className={`sec-chip${cur?.id === x.id ? " on" : ""}`} onClick={() => setSection(x.id)} title={x.note}>
                <b>{x.name}</b>
                <small>{progressLabel(st)}</small>
                <span className={`bar${st.repeating ? " rep" : ""}`}>
                  <span style={{ width: `${barOf(st) * 100}%` }} />
                </span>
              </button>
            ))}
          </nav>
          <p className="sec-note muted">
            {cur ? (
              <>
                <b>{cur.name}</b>
                {cur.note ? ` — ${cur.note}` : ""} · {cur.lines.length} lines{cur.traps.length ? ` + ${cur.traps.length} trap ${cur.traps.length === 1 ? "line" : "lines"}` : ""}
              </>
            ) : (
              <>{sections.length} sections — learn them one at a time, or everything section by section.</>
            )}
          </p>
        </div>
      )}
      <nav className="ctabs">
        {tabs.map(([id, label, n]) => (
          <button key={id} className={`${tab === id ? "on" : ""}${n === 0 ? " zero" : ""}`} onClick={() => setTab(id)}>
            {label}
            {n != null && <span className={`ctab-n${id === "drill" ? " due" : ""}`}>{n}</span>}
          </button>
        ))}
      </nav>
      {tab === "overview" && <Overview packet={packet} color={color} sections={only} />}
      {tab === "tactics" && (
        <MotifGroups
          groups={tactics}
          color={color}
          kind="tactics"
          empty={`No tempting-but-losing moves found for your side in ${where}.`}
          intro="Moves that look natural for your side but lose to a tactic — the reason the repertoire plays something else. Find how the opponent punishes them."
        />
      )}
      {tab === "punish" && (
        <MotifGroups
          groups={punish}
          color={color}
          kind="punish"
          empty={`No common losing moves by the opponent found in ${where}.`}
          intro="Natural moves club players actually play here that lose by force. Find the punishment."
        />
      )}
      {tab === "lines" &&
        (cur ? (
          <LineList key={cur.id} lines={cur.lines} color={color} training={training} />
        ) : (
          <LineList lines={packet.lines} color={color} training={training} sections={sections.length ? sections.map((x) => x.s) : null} />
        ))}
      {tab === "drill" && (
        <>
          <p className="muted drill-intro">
            {cur ? `${cur.name}: ` : ""}
            {scopeLines} lines{scopeTraps > 0 ? ` + ${scopeTraps} trap ${scopeTraps === 1 ? "line" : "lines"} from “Punish the mistake”` : ""}.
            {cur ? " Its own first pass and repetitions — the other sections keep theirs." : sections.length ? " The first pass goes section by section; pick a section above to drill just that one." : ""}
          </p>
          <CourseDrill
            key={cur?.id || "all"}
            lines={cur ? cur.drill : drillLines(packet)}
            color={color}
            training={training}
            onGrade={onGrade}
            onLineDone={onLineDone}
            byPasses
            rank={rank}
            sectionName={cur ? null : namer}
          />
        </>
      )}
    </>
  );
}

// The packet's systems: summary paragraph + your ideas + the opponent's ideas, in summary order.
function systemsOf(packet) {
  const out = [];
  const byName = new Map();
  const get = (name) => {
    if (!byName.has(name)) {
      const s = { name, summary: "", ideas: [], theirs: [] };
      byName.set(name, s);
      out.push(s);
    }
    return byName.get(name);
  };
  const all = [...(packet.ideas || []), ...(packet.theirIdeas || [])];
  const names = [...new Set(all.map((i) => i.group).filter(Boolean))].sort((a, b) => b.length - a.length);
  const only = names.length === 1 ? names[0] : null;
  for (const line of (packet.summary || "").split("\n").filter(Boolean)) {
    const name = names.find((n) => line.startsWith(`${n}: `));
    if (name) get(name).summary = line.slice(name.length + 2);
    else {
      const s = get(only);
      s.summary = s.summary ? `${s.summary} ${line}` : line;
    }
  }
  for (const i of packet.ideas || []) get(i.group || only).ideas.push(i);
  for (const i of packet.theirIdeas || []) get(i.group || only).theirs.push(i);
  return out;
}

function IdeaCards({ ideas, color, kind }) {
  return (
    <div className="idea-grid">
      {ideas.map((idea, i) => (
        <article key={i} className={`idea-card ${kind}${idea.example ? "" : " no-ex"}`}>
          <div className="ic-head">
            <span className="ic-badge">{i + 1}</span>
            <h4>{idea.title}</h4>
          </div>
          <p className="ic-text">{idea.text}</p>
          {idea.example && <ExampleBoard line={idea.example.line} arrows={idea.example.arrows} orientation={color} caption={idea.example.caption} />}
        </article>
      ))}
    </div>
  );
}

export function Overview({ packet, color, sections = null }) {
  const systems = useMemo(() => {
    const all = systemsOf(packet);
    const keep = systemsFor(packet, sections, all.map((s) => s.name));
    return all.filter((s) => keep.includes(s.name));
  }, [packet, sections]);
  const multi = systems.length > 1;
  return (
    <div className="overview">
      {multi && (
        <nav className="sys-toc">
          <span className="muted">In this packet</span>
          {systems.map((s, i) => (
            <button key={i} onClick={() => document.getElementById(`sys-${packet.id}-${i}`)?.scrollIntoView({ behavior: "smooth", block: "start" })}>
              <span className="sys-num sm">{i + 1}</span>
              {s.name || packet.title}
            </button>
          ))}
        </nav>
      )}
      {systems.map((s, i) => (
        <section key={i} className="sys" id={`sys-${packet.id}-${i}`}>
          <header className="sys-head">
            {multi && <span className="sys-num">{i + 1}</span>}
            <div>
              <h2>{s.name || "The game plan"}</h2>
              {s.summary && <p>{s.summary}</p>}
            </div>
          </header>
          {s.ideas.length > 0 && (
            <>
              <h3 className="kind-head mine">
                <i />
                Your ideas <small>green arrows</small>
              </h3>
              <IdeaCards ideas={s.ideas} color={color} kind="mine" />
            </>
          )}
          {s.theirs.length > 0 && (
            <>
              <h3 className="kind-head theirs">
                <i />
                What your opponent wants <small>red arrows</small>
              </h3>
              <IdeaCards ideas={s.theirs} color={color} kind="theirs" />
            </>
          )}
        </section>
      ))}
      <div className="arrow-legend">
        <span className="muted">At the end of every line:</span>
        <span className="al red">the opponent's idea</span>
        <span className="al blue">the reply club players usually choose</span>
        <span className="al green">your plan</span>
      </div>
    </div>
  );
}

const MOTIF_ICONS = [
  [/knight fork/i, "♞"],
  [/queen fork/i, "♛"],
  [/pawn fork/i, "♟"],
  [/bishop fork/i, "♝"],
  [/rook fork/i, "♜"],
  [/fork/i, "⑂"],
  [/\bmat(e|ing)\b|checkmate/i, "#"],
  [/check/i, "+"],
  [/loose/i, "×"],
];
const motifIcon = (title) => (MOTIF_ICONS.find(([re]) => re.test(title)) || [null, "±"])[1];

export function MotifGroups({ groups, color, empty, intro, kind = "" }) {
  if (!groups || !groups.length)
    return (
      <div className="empty-state">
        <span>♘</span>
        <p>{empty}</p>
      </div>
    );
  return (
    <div className="motif-groups">
      {intro && (
        <div className={`callout ${kind}`}>
          <span className="callout-icon">{kind === "punish" ? "⚔" : kind === "tactics" ? "?!" : "!"}</span>
          <p>{intro}</p>
        </div>
      )}
      {groups.map((g, i) => (
        <section key={i} className="motif">
          <header className="motif-head">
            <span className="motif-icon">{motifIcon(g.title)}</span>
            <div>
              <h3>
                {g.title}
                <span className="motif-count">
                  {g.examples.length} {g.examples.length === 1 ? "position" : "positions"}
                </span>
              </h3>
              <p>{g.text}</p>
            </div>
          </header>
          <div className="puzzle-grid">
            {g.examples.map((ex, j) => (
              <Puzzle key={j} line={ex.line} solution={ex.solution} orientation={color} prompt={ex.prompt} explanation={ex.text} />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
