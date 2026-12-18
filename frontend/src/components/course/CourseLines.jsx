import { useEffect, useMemo, useRef, useState } from "react";
import { Chess } from "chess.js";
import Board from "../Board.jsx";
import { START_FEN, figurine, toEpd, gradeSrs, newSrsItem } from "../../chess-utils.js";
import { MoveText } from "./CourseBoards.jsx";
import { STANDALONE } from "../../api.js";
import PlanList, { settleMoves } from "./PlanList.jsx";
import { lineKey, passesOf, packetProgress, lineRecord } from "./lineProgress.js";

function replay(sans) {
  const chess = new Chess(START_FEN);
  return sans.map((san) => {
    const fenBefore = chess.fen();
    const m = chess.move(san);
    return { san: m.san, from: m.from, to: m.to, fenBefore, fenAfter: chess.fen() };
  });
}

const mineAt = (ply, color) => (color === "white" ? ply % 2 === 0 : ply % 2 === 1);

// Analyse a position of a line: the Board tab on the phone, the editor on the desktop.
const analyseLabel = STANDALONE ? "Analyse on board" : "Open in editor";
function analyse(color, sans, cursor) {
  window.dispatchEvent(new CustomEvent(STANDALONE ? "open-board" : "open-editor", { detail: { color, sans, cursor } }));
}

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
            <button className="btn ghost" onClick={() => analyse(color, line.sans, cur)} title="Analyse the position shown, with Stockfish and the explorer">
              {analyseLabel}
            </button>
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
  ["main", "Main lines"],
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
        const rec = lineRecord(training, color, l);
        const plan = parseEnd(l.end?.text).find((r) => r.kind === "plan");
        return { i, main: !!l.main, passes: rec?.passes || 0, clean: rec?.clean || 0, learnedLine: (rec?.clean || 0) > 0, plan: plan?.body };
      })
      // main lines first (learn those first), otherwise in course order
      .sort((a, b) => b.main - a.main || a.i - b.i),
    [lines, color, training],
  );
  const counts = {
    all: info.length,
    main: info.filter((x) => x.main).length,
    todo: info.filter((x) => !x.learnedLine).length,
    learned: info.filter((x) => x.learnedLine).length,
  };
  if (open != null)
    return <LineStepper key={open} line={lines[open]} color={color} index={open} total={lines.length} onNav={setOpen} onBack={() => setOpen(null)} />;
  const shown = info.filter((x) => (filter === "main" ? x.main : filter === "todo" ? !x.learnedLine : filter === "learned" ? x.learnedLine : true));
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
        <span className="muted">A line is learned once you've played all its moves right in a drill. Click a line to step through it.</span>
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
            return (
              <li key={x.i}>
                <button className="cl-row" onClick={() => setOpen(x.i)}>
                  <span className="cl-num">{x.i + 1}</span>
                  <span className="cl-main">
                    <MoveText sans={l.sans} color={color} faded={same} />
                    {x.main && <span className="tag main">main line</span>}
                    {x.plan && <span className="cl-plan">Plan: {x.plan}</span>}
                    {l.edited && <span className="cl-plan cl-new">new from the editor — no notes yet</span>}
                  </span>
                  <span className="cl-prog">
                    {x.learnedLine ? (
                      <span className="tag ok" title={`played ${x.passes}× · ${x.clean}× without a mistake`}>
                        ✓ learned{x.passes > 1 ? ` ×${x.passes}` : ""}
                      </span>
                    ) : x.passes ? (
                      <span className="tag seen" title="played to the end, but not yet without a mistake">
                        gone through{x.passes > 1 ? ` ×${x.passes}` : ""}
                      </span>
                    ) : (
                      <span className="tag new">new</span>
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

const lineId = (l) => l.sans.join(" ");
function shuffle(xs) {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
// A round = every line once. Kept per device, so leaving and coming back continues it.
const roundStore = (key) => `drill.round.${key}`;
function loadRound(key, lines) {
  let saved = null;
  try {
    saved = key ? JSON.parse(localStorage.getItem(roundStore(key)) || "null") : null;
  } catch {}
  const ids = new Set(lines.map(lineId));
  return {
    done: (saved?.done || []).filter((id) => ids.has(id)),
    graded: saved?.graded || [],
    right: saved?.right || 0,
    wrong: saved?.wrong || 0,
    n: 0,
  };
}

/**
 * Play the lines: the opponent's moves are automatic, recall yours.
 * Lines come in random order, each once per round (`roundKey` names the round —
 * the study-plan look or the packet); a position you meet in several lines is
 * graded once per round (a later mistake still counts).
 */
export function CourseDrill({ lines, color, training, onGrade, onLineDone, onFinish, roundKey, byPasses = false }) {
  // byPasses (Course tab): the round is the current pass over the packet, from the synced line
  // records — first all lines once, then each repetition. Otherwise (study plan): a saved round per look.
  const fromPasses = (n) => {
    const stage = packetProgress(training, color, lines).stage;
    return { done: lines.filter((l) => passesOf(training, color, l) > stage).map(lineId), graded: [], right: 0, wrong: 0, n, stage };
  };
  const [round, setRound] = useState(() => (byPasses ? fromPasses(0) : loadRound(roundKey, lines)));
  useEffect(() => {
    if (!roundKey || byPasses) return;
    try {
      localStorage.setItem(roundStore(roundKey), JSON.stringify(round));
    } catch {}
  }, [roundKey, round]);
  // The lines still to do this round, in random order (fixed until a new round starts).
  const order = useMemo(() => {
    const done = new Set(round.done);
    const todo = lines.map((_, i) => i).filter((i) => !done.has(lineId(lines[i])));
    // The main lines of each opening come first, then the rest — each group in random order.
    return [...shuffle(todo.filter((i) => lines[i].main)), ...shuffle(todo.filter((i) => !lines[i].main))];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lines, round.n]);
  const graded = useMemo(() => new Set(round.graded), [round.graded]);
  const [k, setK] = useState(0);
  const [step, setStep] = useState(0);
  const [wrong, setWrong] = useState(false);
  const [focus, setFocus] = useState(null);
  const [view, setView] = useState(null); // reviewing an earlier position: number of plies shown
  const missed = useRef(false); // a mistake in the current line (it then doesn't count as learned)
  useEffect(() => {
    setFocus(null);
    setView(null);
    missed.current = false;
  }, [k]);
  const line = lines[order[k]];
  const plies = useMemo(() => (line ? replay(line.sans) : []), [line]);
  const done = k >= order.length;
  const atEnd = !done && step >= plies.length;
  const cur = plies[step];
  const awaitingMe = !done && !atEnd && mineAt(step, color);

  useEffect(() => {
    if (done || atEnd || awaitingMe || view != null) return; // paused while you look at an earlier move
    const t = setTimeout(() => setStep((s) => s + 1), OPP_DELAY);
    return () => clearTimeout(t);
  }, [done, atEnd, awaitingMe, step, k, view]);

  // A finished line counts as done for this round, and as a pass (clean if no mistake).
  useEffect(() => {
    if (!atEnd || !line) return;
    const id = lineId(line);
    setRound((r) => (r.done.includes(id) ? r : { ...r, done: [...r.done, id] }));
    if (onLineDone) onLineDone(lineKey(color, line), !missed.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [atEnd, line]);

  function grade(key, correct) {
    onGrade(key, gradeItem(training.items[key], correct));
    setRound((r) => ({
      ...r,
      graded: r.graded.includes(key) ? r.graded : [...r.graded, key],
      right: r.right + (correct ? 1 : 0),
      wrong: r.wrong + (correct ? 0 : 1),
    }));
  }

  function onMove(from, to) {
    if (!awaitingMe || view != null) return;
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
      if (!wrong && !graded.has(key)) grade(key, true);
      setWrong(false);
      setStep((s) => s + 1);
    } else if (!wrong) {
      if (!soft) {
        grade(key, false);
        missed.current = true;
      }
      setWrong(soft ? "soft" : true);
    }
  }

  function next() {
    setK((x) => x + 1);
    setStep(0);
    setWrong(false);
  }
  function newRound() {
    if (roundKey && !byPasses) localStorage.removeItem(roundStore(roundKey));
    setRound((r) => (byPasses ? fromPasses(r.n + 1) : { done: [], graded: [], right: 0, wrong: 0, n: r.n + 1 }));
    setK(0);
    setStep(0);
    setWrong(false);
  }

  const score = { right: round.right, wrong: round.wrong };
  useEffect(() => {
    if (!done || !onFinish) return;
    if (roundKey && !byPasses) localStorage.removeItem(roundStore(roundKey));
    onFinish(score);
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
          <h2>{!byPasses ? "Round complete" : round.stage === 0 ? "All lines gone through" : `Repetition ${round.stage} complete`}</h2>
          <p className="muted">
            All {lines.length} lines done · {score.right} correct, {score.wrong} missed this time.
          </p>
          <button className="btn primary" onClick={newRound}>
            {byPasses ? `↺ Start repetition ${round.stage + 1}` : "↺ Start a new round"}
          </button>
        </div>
      </div>
    );
  }
  const reviewing = view != null && view !== step;
  const shownPly = reviewing ? view : step;
  const fen = shownPly > 0 ? plies[shownPly - 1].fenAfter : START_FEN;
  // Trap lines look like any other line until you've played them out.
  const trap = atEnd ? line.trap : null;
  const focusArrows = focus && atEnd ? focus.arrows : null;
  const shapes = reviewing ? [] : wrong && cur ? [{ orig: cur.from, dest: cur.to, brush: "mine" }] : atEnd ? focusArrows || line.end?.arrows || [] : [];
  const state = wrong === "soft" ? "you" : wrong ? "bad" : atEnd ? "ok" : awaitingMe ? "you" : "wait";
  const mistakeLabel = trap ? `${Math.floor((trap.at - 1) / 2) + 1}${(trap.at - 1) % 2 ? "…" : "."}${figurine(trap.mistake)}` : "";
  const doneCount = round.done.length;
  return (
    <div className="course-stepper">
      <div className="cs-board">
        <Board fen={fen} orientation={color} lastMove={shownPly > 0 ? [plies[shownPly - 1].from, plies[shownPly - 1].to] : null} movableColor={awaitingMe && !reviewing ? color : null} shapes={shapes} onMove={onMove} />
      </div>
      <div className="cs-side">
        <div className="dp">
          <div className="dp-top">
            <span>
              {byPasses && <span className={`dp-stage${round.stage ? " rep" : ""}`}>{round.stage ? `Repetition ${round.stage}` : "First pass"}</span>}
              Line <b>{Math.min(doneCount + (atEnd ? 0 : 1), lines.length)}</b> of {lines.length}
              {trap && <span className="tag trap">⚔ trap line</span>}
            </span>
            <span className="dp-score">
              <span className="ok">✓ {score.right}</span>
              <span className="bad">✗ {score.wrong}</span>
            </span>
          </div>
          <div className={`dp-bar${byPasses && round.stage ? " rep" : ""}`}>
            <span style={{ width: `${(doneCount / lines.length) * 100}%` }} />
          </div>
          {!onFinish && !byPasses && doneCount > 0 && !atEnd && (
            <button className="link-btn dp-restart" onClick={newRound}>
              start a new round
            </button>
          )}
        </div>
        {reviewing && (
          <div className="drill-review">
            <span>
              Looking at {shownPly === 0 ? "the start position" : `the position after ${Math.floor((shownPly - 1) / 2) + 1}${(shownPly - 1) % 2 ? "…" : "."}${figurine(plies[shownPly - 1].san)}`}
              {!atEnd && " — the drill waits."}
            </span>
            <span className="dr-actions">
              <button className="btn" onClick={() => setView(null)}>
                {atEnd ? "Back to the final position" : "Back to the drill"}
              </button>
              <button className="btn ghost" onClick={() => analyse(color, plies.slice(0, step).map((p) => p.san), shownPly)}>
                {analyseLabel}
              </button>
            </span>
          </div>
        )}
        <div className={`drill-state ${state}`}>
          {wrong === "soft" ? (
            <>The line continues with {figurine(cur.san)} — play it to go on (other moves may be fine too; not counted as a miss).</>
          ) : wrong ? (
            <>✗ The move here is {figurine(cur.san)} — play it to continue.</>
          ) : atEnd ? (
            <>{trap ? "✓ Punished" : "✓ Line complete"}</>
          ) : awaitingMe ? (
            <>Your move</>
          ) : (
            <span className="dots">Opponent is moving</span>
          )}
        </div>
        <div className="cs-moves drill-moves">
          {step === 0 ? (
            <span className="muted">The line starts from the initial position.</span>
          ) : (
            plies.slice(0, step).map((p, i) => (
              <button
                key={i}
                className={`cs-move${i + 1 === shownPly ? " cur" : ""}${mineAt(i, color) ? " mine" : ""}`}
                onClick={() => setView(i + 1 === step ? null : i + 1)}
                title="Look at this position again"
              >
                {i % 2 === 0 && <span className="mvt-n">{i / 2 + 1}.</span>}
                {figurine(p.san)}
              </button>
            ))
          )}
        </div>
        {atEnd && !reviewing && (
          <button className="link-btn dr-analyse" onClick={() => analyse(color, plies.map((p) => p.san), plies.length)}>
            {analyseLabel} — the final position
          </button>
        )}
        {atEnd && (
          <>
            {trap ? (
              <div className="end-ideas trap-end">
                <div className="ei-head">
                  <span className="ei-title">This was a trap line: why {mistakeLabel} loses</span>
                  <span className="tag trap">⚔ {trap.motif}</span>
                </div>
                <p>{trap.text}</p>
              </div>
            ) : (
              <EndIdeas end={line.end} fen={fen} color={color} focused={focus} onFocus={setFocus} />
            )}
            <button className="btn primary next-line" onClick={next}>
              {k + 1 >= order.length ? "Finish round" : "Next line →"}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
