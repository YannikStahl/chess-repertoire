import { useEffect, useMemo, useState } from "react";
import { api } from "../../api.js";
import { isDue } from "../../chess-utils.js";
import Drill from "../Drill.jsx";
import { ExampleBoard, Puzzle } from "./CourseBoards.jsx";
import { LineList, CourseDrill, lineKeys } from "./CourseLines.jsx";
import "./course.css";

const TABS = [
  ["overview", "Overview"],
  ["tactics", "Tactics"],
  ["punish", "Punish the mistake"],
  ["lines", "Lines"],
  ["drill", "Drill"],
];

function progress(packet, color, training) {
  const keys = new Set(packet.lines.flatMap((l) => lineKeys(l.sans, color)));
  let learned = 0;
  let due = 0;
  for (const k of keys) {
    const it = training.items[k];
    if (it && it.reps > 0) learned++;
    if (it && it.reps > 0 && isDue(it)) due++;
  }
  return { total: keys.size, learned, due };
}

/**
 * The opening course: packets of related lines, each with an overview of the
 * ideas, the tactics behind the moves, how to punish natural mistakes, the
 * lines themselves and a drill. "Free drill" keeps the old label-based drill.
 */
export default function CourseView({ color, rep, training, categoryMembers, onGrade }) {
  const [course, setCourse] = useState(null);
  const [packetId, setPacketId] = useState(null);
  const [tab, setTab] = useState("overview");

  useEffect(() => {
    setCourse(null);
    api.getCourse(color).then(setCourse).catch(() => setCourse({ exists: false }));
  }, [color]);

  const packets = course?.packets || [];
  const stats = useMemo(() => Object.fromEntries(packets.map((p) => [p.id, progress(p, color, training)])), [packets, color, training]);
  const packet = packets.find((p) => p.id === packetId) || null;

  useEffect(() => {
    if (packets.length && !packetId) setPacketId(packets[0].id);
  }, [packets, packetId]);

  if (!course) return <div className="loading">Loading course…</div>;

  return (
    <main className="main course">
      <aside className="course-side">
        <h2>{color === "white" ? "♙ White course" : "♟ Black course"}</h2>
        {course.exists === false && <p className="empty">No course file yet for {color}.</p>}
        <ul className="packet-list">
          {packets.map((p) => {
            const s = stats[p.id];
            return (
              <li key={p.id}>
                <button className={`packet-item${p.id === packetId ? " on" : ""}`} onClick={() => { setPacketId(p.id); setTab("overview"); }}>
                  <span className="pk-title">{p.title}</span>
                  <span className="pk-meta">
                    {p.lines.length} lines · {s.learned}/{s.total} learned{s.due ? ` · ${s.due} due` : ""}
                  </span>
                  <span className="pk-bar"><span style={{ width: `${s.total ? (s.learned / s.total) * 100 : 0}%` }} /></span>
                </button>
              </li>
            );
          })}
          <li>
            <button className={`packet-item free${packetId === "__free" ? " on" : ""}`} onClick={() => setPacketId("__free")}>
              <span className="pk-title">Free drill (by label)</span>
              <span className="pk-meta">the whole repertoire, positions or lines</span>
            </button>
          </li>
        </ul>
      </aside>

      <section className="course-main">
        {packetId === "__free" ? (
          <Drill key={color} rep={rep} training={training} categoryMembers={categoryMembers} onGrade={onGrade} />
        ) : packet ? (
          <>
            <header className="course-head">
              <h1>{packet.title}</h1>
              <p className="course-summary">{packet.summary}</p>
              <div className="seg course-tabs">
                {TABS.map(([id, label]) => (
                  <button key={id} className={tab === id ? "on" : ""} onClick={() => setTab(id)}>
                    {label}
                    {id === "tactics" && packet.tactics?.length ? ` (${packet.tactics.length})` : ""}
                    {id === "punish" && packet.punish?.length ? ` (${packet.punish.length})` : ""}
                    {id === "lines" ? ` (${packet.lines.length})` : ""}
                  </button>
                ))}
              </div>
            </header>
            {tab === "overview" && <Overview packet={packet} color={color} />}
            {tab === "tactics" && (
              <MotifGroups
                groups={packet.tactics}
                color={color}
                empty="No tempting-but-losing moves found for your side in these lines."
                intro="Moves that look natural for your side but lose to a tactic — the reason the repertoire plays something else. Find how the opponent punishes them."
              />
            )}
            {tab === "punish" && (
              <MotifGroups
                groups={packet.punish}
                color={color}
                empty="No common losing moves by the opponent found in these lines."
                intro="Natural moves club players actually play here that lose by force. Find the punishment."
              />
            )}
            {tab === "lines" && <LineList key={packet.id} lines={packet.lines} color={color} training={training} />}
            {tab === "drill" && <CourseDrill key={packet.id} lines={packet.lines} color={color} training={training} onGrade={onGrade} />}
          </>
        ) : (
          <p className="empty">Pick a packet.</p>
        )}
      </section>
    </main>
  );
}

function IdeaCards({ ideas, color, kind }) {
  return (
    <div className="idea-grid">
      {ideas.map((idea, i) => (
        <article key={i} className={`panel idea-card ${kind}`}>
          {idea.group && <span className="idea-group">{idea.group}</span>}
          <h3>{idea.title}</h3>
          <p>{idea.text}</p>
          {idea.example ? (
            <ExampleBoard line={idea.example.line} arrows={idea.example.arrows} orientation={color} caption={idea.example.caption} />
          ) : (
            <p className="muted">No example position in these lines.</p>
          )}
        </article>
      ))}
    </div>
  );
}

export function Overview({ packet, color }) {
  return (
    <>
      <h2 className="ov-head">Your ideas <span className="muted">— green arrows</span></h2>
      <IdeaCards ideas={packet.ideas} color={color} kind="mine" />
      {packet.theirIdeas?.length > 0 && (
        <>
          <h2 className="ov-head">What your opponent wants <span className="muted">— red arrows</span></h2>
          <IdeaCards ideas={packet.theirIdeas} color={color} kind="theirs" />
        </>
      )}
      <p className="muted ov-legend">At the end of each line: red = the opponent's idea, blue = the reply club players usually choose, green = your plan.</p>
    </>
  );
}

export function MotifGroups({ groups, color, empty, intro }) {
  if (!groups || !groups.length) return <p className="empty">{empty}</p>;
  return (
    <div className="motif-groups">
      <p className="muted">{intro}</p>
      {groups.map((g, i) => (
        <section key={i} className="panel motif-group">
          <h3>{g.title}</h3>
          <p>{g.text}</p>
          {g.examples.map((ex, j) => (
            <Puzzle key={j} line={ex.line} solution={ex.solution} orientation={color} prompt={ex.prompt} explanation={ex.text} />
          ))}
        </section>
      ))}
    </div>
  );
}
