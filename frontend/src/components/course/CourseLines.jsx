import { useEffect, useMemo, useState } from "react";
import { Chess } from "chess.js";
import Board from "../Board.jsx";
import { START_FEN, figurine, toEpd, gradeSrs, newSrsItem } from "../../chess-utils.js";
import { MoveText } from "./CourseBoards.jsx";
import { STANDALONE } from "../../api.js";
import PlanList, { settleMoves } from "./PlanList.jsx";

function replay(sans) {
  const chess = new Chess(START_FEN);
  return sans.map((san) => {
    const fenBefore = chess.fen();
    const m = chess.move(san);
    return { san: m.san, from: m.from, to: m.to, fenBefore, fenAfter: chess.fen() };
  });
}

const mineAt = (ply, color) => (color === "white" ? ply % 2 === 0 : ply % 2 === 1);

/**
 * A position counts as learned once you've answered it in the course.
 * Records marked "legacy" come from the old drill (before the course) and don't count.
 */
export const isLearned = (it) => !!it && it.reps > 0 && !it.legacy;

/** Start a review from the stored record; a legacy record becomes an active one. */
export function gradeItem(it, correct) {
  const base = it ? { ...it } : newSrsItem();
  delete base.legacy;
  return gradeSrs(base, correct);
}

/** Spaced-repetition keys of the user's own moves in a line. */
export function lineKeys(sans, color) {
  const out = [];
  const chess = new Chess(START_FEN);
  sans.forEach((s, i) => {
    if (mineAt(i, color)) out.push(`${color}:${toEpd(chess.fen())}`);
    chess.move(s);
  });
  return out;
}

/**
 * Split a line-end note ("Their idea: … Expect … Your plan: … Stockfish: …")
 * into labelled rows. The colours match the arrows on the board.
 */
export function parseEnd(text) {
  if (!text) return [];
  return text
    .split(/\.\s(?=Their |Expect |Your plan:|Stockfish:)/)
    .map((seg) => seg.trim().replace(/\.$/, ""))
    .filter(Boolean)
    .map((seg) => {
      let m;
      if ((m = seg.match(/^Their idea:\s*(.*)$/s))) return { kind: "their", label: "Their idea", body: m[1] };
      if ((m = seg.match(/^Their most dangerous try:\s*(.*)$/s))) return { kind: "their", label: "Their best try", body: m[1] };
      if ((m = seg.match(/^Expect\s+(.*)$/s))) return { kind: "expect", label: "Most played", body: m[1] };
      if ((m = seg.match(/^Your plan:\s*(.*)$/s))) {
        const [plan, idea] = m[1].split(/\s+—\s+idea:\s*/);
        return { kind: "plan", label: "Next move", body: plan, sub: idea };
      }
      if ((m = seg.match(/^Stockfish:\s*(.*)$/s))) return { kind: "eval", label: "Stockfish", body: m[1] };
      return { kind: "note", label: "Note", body: seg };
    });
}

function evalTone(s) {
  if (/better|winning/.test(s)) return "good";
  if (/worse|losing/.test(s)) return "warn";
  return "even";
}

export function EndIdeas({ end, fen, color, focused, onFocus }) {
  const rows = useMemo(() => parseEnd(end?.text), [end]);
  const then = useMemo(() => settleMoves(end?.text), [end]);
  if (!rows.length) return null;
  const ev = rows.find((r) => r.kind === "eval");
  return (
    <div className="end-ideas">
      <div className="ei-head">
        <span className="ei-title">Ideas in the final position</span>
        {ev && <span className={`ei-eval ${evalTone(ev.body)}`}>Stockfish: {ev.body}</span>}
      </div>
      <dl className="ei-rows">
        {rows
          .filter((r) => r.kind !== "eval")
          .map((r, i) => (
            <div key={i} className={`ei-row ei-${r.kind}`}>
              <dt>
                <i className="ei-dot" />
                {r.label}
              </dt>
              <dd>
                {r.body}
                {r.sub && <span className="ei-sub">Idea: {r.sub}</span>}
              </dd>
            </div>
          ))}
      </dl>
      {fen && color && <PlanList fen={fen} color={color} then={then} focused={focused} onFocus={onFocus} />}
    </div>
  );
}

/** Step through one line; the final position shows its ideas and arrows. */
export function LineStepper({ line, color, index, total, onNav, onBack }) {
  const plies = useMemo(() => replay(line.sans), [line]);
  const [cur, setCur] = useState(plies.length);
  useEffect(() => setCur(plies.length), [plies]);
  useEffect(() => {
    const onKey = (e) => {
      if (e.target.closest && e.target.closest("input, textarea, select")) return;
      if (e.key === "ArrowLeft") setCur((c) => Math.max(0, c - 1));
      else if (e.key === "ArrowRight") setCur((c) => Math.min(plies.length, c + 1));
      else return;
      e.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [plies.length]);
  const atEnd = cur === plies.length;
  const fen = cur > 0 ? plies[cur - 1].fenAfter : START_FEN;
  const [focus, setFocus] = useState(null); // a middlegame plan shown on the board
  useEffect(() => setFocus(null), [cur, line]);
  const shapes = useMemo(() => (atEnd ? (focus ? focus.arrows : line.end?.arrows || []) : []), [atEnd, line, focus]);
  const lastMove = useMemo(() => (cur > 0 ? [plies[cur - 1].from, plies[cur - 1].to] : null), [cur, plies]);
  return (
    <div className="course-stepper">
      <div className="cs-board">
        <Board fen={fen} orientation={color} lastMove={lastMove} movableColor={null} shapes={shapes} />
        <div className="cs-nav">
          <button className="nav-btn" onClick={() => setCur(0)} title="Start">⏮</button>
          <button className="nav-btn" onClick={() => setCur((c) => Math.max(0, c - 1))} title="Back (←)">◀</button>
          <span className="cs-ply">
            {cur} / {plies.length}
          </span>
          <button className="nav-btn" onClick={() => setCur((c) => Math.min(plies.length, c + 1))} title="Forward (→)">▶</button>
          <button className="nav-btn" onClick={() => setCur(plies.length)} title="End">⏭</button>
        </div>
      </div>
      <div className="cs-side">
        {(onBack || onNav) && (
          <div className="cs-top">
            {onBack && (
              <button className="btn ghost" onClick={onBack}>
                ← All lines
              </button>
            )}
            {STANDALONE && (
              <button className="btn ghost" onClick={() => window.dispatchEvent(new CustomEvent("open-board", { detail: { color, sans: line.sans } }))}>
                Open on board
              </button>
            )}
            {total != null && (
              <span className="cs-count">
                Line <b>{index + 1}</b> of {total}
              </span>
            )}
            {onNav && (
              <span className="cs-pager">
                <button className="btn ghost" disabled={index === 0} onClick={() => onNav(index - 1)}>
                  ‹ Prev
                </button>
                <button className="btn ghost" disabled={index >= total - 1} onClick={() => onNav(index + 1)}>
                  Next ›
                </button>
              </span>
            )}
          </div>
        )}
        <div className="cs-moves">
          {plies.map((p, i) => (
            <button key={i} className={`cs-move${i + 1 === cur ? " cur" : ""}${mineAt(i, color) ? " mine" : ""}`} onClick={() => setCur(i + 1)}>
              {i % 2 === 0 && <span className="mvt-n">{i / 2 + 1}.</span>}
              {figurine(p.san)}
            </button>
          ))}
        </div>
        {atEnd ? (
          line.end ? (
            <EndIdeas end={line.end} fen={fen} color={color} focused={focus} onFocus={setFocus} />
          ) : (
            <div className="cs-hint">No notes for this line yet — it was added or extended in the editor.</div>
          )
        ) : (
          <div className="cs-hint">
            Step through with ← → — the ideas appear at the end of the line.
            <button className="btn ghost" onClick={() => setCur(plies.length)}>
              Jump to the end ⏭
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

const FILTERS = [
  ["all", "All"],
  ["todo", "To learn"],
  ["learned", "Learned"],
];

/** List of the packet's lines; click one to step through it. */
export function LineList({ lines, color, training }) {
  const [open, setOpen] = useState(null);
  const [filter, setFilter] = useState("all");
  const info = useMemo(
    () =>
      lines.map((l, i) => {
        const keys = lineKeys(l.sans, color);
        const items = keys.map((k) => training.items[k]);
        const learned = items.filter(isLearned).length;
        const plan = parseEnd(l.end?.text).find((r) => r.kind === "plan");
        return { i, n: keys.length, learned, plan: plan?.body };
      }),
    [lines, color, training],
  );
  const counts = {
    all: info.length,
    todo: info.filter((x) => x.learned < x.n).length,
    learned: info.filter((x) => x.learned === x.n).length,
  };
  if (open != null)
    return <LineStepper key={open} line={lines[open]} color={color} index={open} total={lines.length} onNav={setOpen} onBack={() => setOpen(null)} />;
  const shown = info.filter((x) => (filter === "todo" ? x.learned < x.n : filter === "learned" ? x.learned === x.n : true));
  return (
    <div className="line-list">
      <div className="ll-bar">
        <div className="chip-filter">
          {FILTERS.map(([id, label]) => (
            <button key={id} className={filter === id ? "on" : ""} onClick={() => setFilter(id)} disabled={!counts[id] && id !== "all"}>
              {label} <span>{counts[id]}</span>
            </button>
          ))}
        </div>
        <span className="muted">Your moves are bright; moves shared with the line above are faded. Click a line to step through it.</span>
      </div>
      {shown.length === 0 ? (
        <p className="empty">Nothing here right now.</p>
      ) : (
        <ol className="course-line-list">
          {shown.map((x, k) => {
            const l = lines[x.i];
            const prev = k > 0 ? lines[shown[k - 1].i].sans : [];
            let same = 0;
            while (same < l.sans.length - 1 && prev[same] === l.sans[same]) same++;
            const pct = x.n ? (x.learned / x.n) * 100 : 0;
            return (
              <li key={x.i}>
                <button className="cl-row" onClick={() => setOpen(x.i)}>
                  <span className="cl-num">{x.i + 1}</span>
                  <span className="cl-main">
                    <MoveText sans={l.sans} color={color} faded={same} />
                    {x.plan && <span className="cl-plan">Plan: {x.plan}</span>}
                    {l.edited && <span className="cl-plan cl-new">new from the editor — no notes yet</span>}
                  </span>
                  <span className="cl-prog">
                    {x.learned === x.n ? (
                      <span className="tag ok">✓ learned</span>
                    ) : (
                      <>
                        <span className="mini-bar">
                          <span style={{ width: `${pct}%` }} />
                        </span>
                        <span className="cl-frac">
                          {x.learned}/{x.n}
                        </span>
                      </>
                    )}
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}

const OPP_DELAY = 550;

/** Play the packet's lines: the opponent's moves are automatic, recall yours. */
export function CourseDrill({ lines, color, training, onGrade, onFinish }) {
  // Lines with moves you haven't learned yet (or just missed) first, then the rest.
  // When to repeat a packet is the study plan's job, not the drill's.
  const order = useMemo(() => {
    const scored = lines.map((l, i) => {
      const items = lineKeys(l.sans, color).map((k) => training.items[k]);
      const open = items.filter((it) => !isLearned(it) || it.interval === 0).length;
      return { i, open, r: Math.random() };
    });
    return scored.sort((a, b) => (b.open > 0) - (a.open > 0) || a.r - b.r).map((x) => x.i);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lines, color]);
  const [k, setK] = useState(0);
  const [step, setStep] = useState(0);
  const [wrong, setWrong] = useState(false);
  const [score, setScore] = useState({ right: 0, wrong: 0 });
  const [focus, setFocus] = useState(null);
  useEffect(() => setFocus(null), [k]);
  const line = lines[order[k]];
  const plies = useMemo(() => (line ? replay(line.sans) : []), [line]);
  const done = k >= order.length;
  const atEnd = !done && step >= plies.length;
  const cur = plies[step];
  const awaitingMe = !done && !atEnd && mineAt(step, color);

  useEffect(() => {
    if (done || atEnd || awaitingMe) return;
    const t = setTimeout(() => setStep((s) => s + 1), OPP_DELAY);
    return () => clearTimeout(t);
  }, [done, atEnd, awaitingMe, step, k]);

  function onMove(from, to) {
    if (!awaitingMe) return;
    let m;
    try {
      m = new Chess(cur.fenBefore).move({ from, to, promotion: "q" });
    } catch {
      return;
    }
    const key = `${color}:${toEpd(cur.fenBefore)}`;
    // In a trap line only the first punishing move is graded strictly: later
    // moves follow Stockfish's line, and other moves may win just as well.
    const soft = line.trap && step > line.trap.at;
    if (m.san === cur.san) {
      if (!wrong) {
        onGrade(key, gradeItem(training.items[key], true));
        setScore((s) => ({ ...s, right: s.right + 1 }));
      }
      setWrong(false);
      setStep((s) => s + 1);
    } else if (!wrong) {
      if (!soft) {
        onGrade(key, gradeItem(training.items[key], false));
        setScore((s) => ({ ...s, wrong: s.wrong + 1 }));
      }
      setWrong(soft ? "soft" : true);
    }
  }

  function next() {
    setK((x) => x + 1);
    setStep(0);
    setWrong(false);
  }

  useEffect(() => {
    if (done && onFinish) onFinish(score);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [done]);

  if (done) {
    if (onFinish) return null;
    const total = score.right + score.wrong;
    const pct = total ? Math.round((score.right / total) * 100) : 100;
    return (
      <div className="cdrill-done">
        <div className="dd-ring" style={{ "--p": pct }}>
          <span>{pct}%</span>
        </div>
        <div>
          <h2>Packet complete</h2>
          <p className="muted">
            {score.right} correct, {score.wrong} missed across {order.length} lines.
          </p>
          <button className="btn primary" onClick={() => { setK(0); setStep(0); setScore({ right: 0, wrong: 0 }); }}>
            ↺ Drill again
          </button>
        </div>
      </div>
    );
  }
  const fen = step > 0 ? plies[step - 1].fenAfter : START_FEN;
  const trap = line.trap;
  const focusArrows = focus && atEnd ? focus.arrows : null;
  const atMistake = trap && step === trap.at;
  const pastMistake = trap && step > trap.at;
  const mistakePly = trap ? plies[trap.at - 1] : null;
  const shapes =
    wrong && cur
      ? [{ orig: cur.from, dest: cur.to, brush: "mine" }]
      : atMistake && awaitingMe && mistakePly
        ? [{ orig: mistakePly.from, dest: mistakePly.to, brush: "red" }]
        : atEnd
          ? focusArrows || line.end?.arrows || []
          : [];
  const state = wrong === "soft" ? "punish" : wrong ? "bad" : atEnd ? "ok" : awaitingMe ? (trap && step >= trap.at ? "punish" : "you") : "wait";
  const mistakeLabel = trap ? `${Math.floor((trap.at - 1) / 2) + 1}${(trap.at - 1) % 2 ? "…" : "."}${figurine(trap.mistake)}` : "";
  return (
    <div className="course-stepper">
      <div className="cs-board">
        <Board fen={fen} orientation={color} lastMove={step > 0 ? [plies[step - 1].from, plies[step - 1].to] : null} movableColor={awaitingMe ? color : null} shapes={shapes} onMove={onMove} />
      </div>
      <div className="cs-side">
        <div className="dp">
          <div className="dp-top">
            <span>
              Line <b>{k + 1}</b> of {order.length}
              {trap && <span className="tag trap">⚔ trap line</span>}
            </span>
            <span className="dp-score">
              <span className="ok">✓ {score.right}</span>
              <span className="bad">✗ {score.wrong}</span>
            </span>
          </div>
          <div className="dp-bar">
            <span style={{ width: `${((k + (atEnd ? 1 : 0)) / order.length) * 100}%` }} />
          </div>
        </div>
        <div className={`drill-state ${state}`}>
          {wrong === "soft" ? (
            <>Stockfish continues with {figurine(cur.san)} — play it to go on (other moves may win too; not counted as a miss).</>
          ) : wrong ? (
            <>
              ✗ {trap && step >= trap.at ? "The punishing move" : "The repertoire move"} is {figurine(cur.san)} — play it to continue.
            </>
          ) : atEnd ? (
            <>{trap ? "✓ Punished" : "✓ Line complete"}</>
          ) : atMistake && awaitingMe ? (
            <>⚔ {mistakeLabel}? — punish the mistake!</>
          ) : pastMistake && awaitingMe ? (
            <>⚔ Keep going — collect the win</>
          ) : awaitingMe ? (
            <>Your move</>
          ) : (
            <span className="dots">Opponent is moving</span>
          )}
        </div>
        <div className="cs-moves drill-moves">
          {step === 0 ? <span className="muted">The line starts from the initial position.</span> : <MoveText sans={plies.slice(0, step).map((p) => p.san)} color={color} />}
        </div>
        {trap && !atEnd && <p className="trap-note">{trap.motif} — this line ends with a mistake club players often make here.</p>}
        {atEnd && (
          <>
            {trap ? (
              <div className="end-ideas trap-end">
                <div className="ei-head">
                  <span className="ei-title">Why {mistakeLabel} loses</span>
                  <span className="tag trap">⚔ {trap.motif}</span>
                </div>
                <p>{trap.text}</p>
              </div>
            ) : (
              <EndIdeas end={line.end} fen={fen} color={color} focused={focus} onFocus={setFocus} />
            )}
            <button className="btn primary next-line" onClick={next}>
              Next line →
            </button>
          </>
        )}
      </div>
    </div>
  );
}
