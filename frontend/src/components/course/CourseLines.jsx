import { useEffect, useMemo, useRef, useState } from "react";
import { Chess } from "chess.js";
import Board from "../Board.jsx";
import { START_FEN, figurine, toEpd, gradeSrs, newSrsItem } from "../../chess-utils.js";
import { MoveText } from "./CourseBoards.jsx";
import { STANDALONE } from "../../api.js";
import PlanList, { settleMoves } from "./PlanList.jsx";
import { lineKey, passesOf, packetProgress, lineRecord } from "./lineProgress.js";
import { explainLine } from "../../plans/explain.js";

const plyLabel = (i, san) => `${Math.floor(i / 2) + 1}${i % 2 ? "…" : "."}${figurine(san)}`;

/**
 * Related order for learning: each main line first, then the lines that branch
 * off it (sharing its first moves), then the next main line and its relatives —
 * like walking the repertoire tree, main branches first. With `rank` (a line's
 * section), one section after the other.
 */
function relatedOrder(lines, idx, rank) {
  const info = new Map();
  lines.forEach((l, i) => {
    for (let d = 1; d <= l.sans.length; d++) {
      const key = l.sans.slice(0, d).join(" ");
      const cur = info.get(key) || { main: false, first: Infinity };
      info.set(key, { main: cur.main || !!l.main, first: Math.min(cur.first, i) });
    }
  });
  return [...idx].sort((a, b) => {
    const bySection = rank ? rank(lines[a]) - rank(lines[b]) : 0;
    if (bySection) return bySection;
    const A = lines[a].sans;
    const B = lines[b].sans;
    let d = 0;
    while (d < A.length && d < B.length && A[d] === B[d]) d++;
    if (d === A.length || d === B.length) return A.length - B.length;
    const pa = info.get(A.slice(0, d + 1).join(" "));
    const pb = info.get(B.slice(0, d + 1).join(" "));
    return pb.main - pa.main || pa.first - pb.first;
  });
}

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
 * Keep a panel from getting shorter while it's on screen. On a phone a page that
 * shrinks under you (a hint line gone, the notes of a finished line removed)
 * makes the board jump; growing is harmless.
 */
function useNoShrink(ref) {
  const st = useRef({ el: null, ro: null, max: 0 });
  useEffect(() => {
    const el = ref.current;
    const cur = st.current;
    if (el === cur.el) return;
    cur.ro?.disconnect();
    Object.assign(cur, { el, ro: null, max: 0 });
    if (!el || typeof ResizeObserver === "undefined") return;
    cur.ro = new ResizeObserver(() => {
      const h = el.offsetHeight;
      if (h > cur.max) {
        cur.max = h;
        el.style.minHeight = `${h}px`;
      }
    });
    cur.ro.observe(el);
  });
  useEffect(() => () => st.current.ro?.disconnect(), []);
}

/** Scroll the board back into view if it's (partly) off screen — e.g. after reading a line's notes. */
function bringIntoView(el) {
  if (!el) return;
  const sc = el.closest(".main");
  const box = sc ? sc.getBoundingClientRect() : { top: 0, bottom: window.innerHeight };
  const r = el.getBoundingClientRect();
  if (r.top < box.top || r.bottom > box.bottom) el.scrollIntoView({ block: "start", behavior: "smooth" });
}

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
  const explained = useMemo(() => explainLine(line.sans), [line]);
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
  const rootRef = useRef(null);
  useNoShrink(rootRef);
  return (
    <div className="course-stepper" ref={rootRef}>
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
        <p className="drill-explain">
          {cur > 0 ? (
            <>
              <b>{plyLabel(cur - 1, plies[cur - 1].san)}</b> {explained[cur - 1]}
            </>
          ) : (
            <span className="muted">Step through the line: each move is explained here.</span>
          )}
        </p>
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

/**
 * List of the packet's lines; click one to step through it. With `sections`
 * ([{ name, note, lines }]) the lines are grouped under section headers.
 */
export function LineList({ lines, color, training, sections = null }) {
  const [open, setOpen] = useState(null); // { list: line indices in the order shown, pos }
  const [filter, setFilter] = useState("all");
  const secOf = useMemo(() => {
    const m = new Map();
    (sections || []).forEach((s, k) => s.lines.forEach((l) => m.set(l, k)));
    return m;
  }, [sections]);
  const info = useMemo(
    () =>
      lines.map((l, i) => {
        const rec = lineRecord(training, color, l);
        const plan = parseEnd(l.end?.text).find((r) => r.kind === "plan");
        return { i, sec: secOf.get(l) ?? 0, main: !!l.main, passes: rec?.passes || 0, clean: rec?.clean || 0, misses: rec?.misses || 0, learnedLine: (rec?.clean || 0) > 0, plan: plan?.body };
      })
      // by section; main lines first (learn those first), otherwise in course order
      .sort((a, b) => a.sec - b.sec || b.main - a.main || a.i - b.i),
    [lines, color, training, secOf],
  );
  const counts = {
    all: info.length,
    main: info.filter((x) => x.main).length,
    todo: info.filter((x) => !x.learnedLine).length,
    learned: info.filter((x) => x.learnedLine).length,
  };
  if (open)
    return (
      <LineStepper
        key={open.list[open.pos]}
        line={lines[open.list[open.pos]]}
        color={color}
        index={open.pos}
        total={open.list.length}
        onNav={(pos) => setOpen((o) => ({ ...o, pos }))}
        onBack={() => setOpen(null)}
      />
    );
  const shown = info.filter((x) => (filter === "main" ? x.main : filter === "todo" ? !x.learnedLine : filter === "learned" ? x.learnedLine : true));
  const secCount = (k) => {
    const xs = info.filter((x) => x.sec === k);
    return `${xs.length} ${xs.length === 1 ? "line" : "lines"} · ${xs.filter((x) => x.learnedLine).length} learned`;
  };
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
            const head = sections && (k === 0 || shown[k - 1].sec !== x.sec) ? sections[x.sec] : null;
            const prev = k > 0 && !head ? lines[shown[k - 1].i].sans : [];
            let same = 0;
            while (same < l.sans.length - 1 && prev[same] === l.sans[same]) same++;
            return (
              <li key={x.i} className={head ? "cl-first" : undefined}>
                {head && (
                  <div className="ll-sec">
                    <b>{head.name}</b>
                    {head.note && <span className="muted">{head.note}</span>}
                    <small>{secCount(x.sec)}</small>
                  </div>
                )}
                <button className="cl-row" onClick={() => setOpen({ list: shown.map((y) => y.i), pos: k })}>
                  <span className="cl-num">{k + 1}</span>
                  <span className="cl-main">
                    <MoveText sans={l.sans} color={color} faded={same} />
                    {x.main && <span className="tag main">main line</span>}
                    {x.plan && <span className="cl-plan">Plan: {x.plan}</span>}
                    {l.edited && <span className="cl-plan cl-new">new from the editor — no notes yet</span>}
                  </span>
                  <span className="cl-prog">
                    {x.learnedLine ? (
                      <span className="tag ok" title={`${x.passes} round${x.passes === 1 ? "" : "s"} passed · ${x.clean}× without a mistake${x.misses ? ` · ${x.misses}× with a mistake (played again)` : ""}`}>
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
export function CourseDrill({ lines, color, training, onGrade, onLineDone, onFinish, roundKey, byPasses = false, learning = false, rank = null, sectionName = null }) {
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
  // Learning (first pass / a learn session): related order, explanations, hints.
  // Repetition: random order, no hints.
  const learnMode = byPasses ? round.stage === 0 : learning;
  const order = useMemo(() => {
    const done = new Set(round.done);
    const todo = lines.map((_, i) => i).filter((i) => !done.has(lineId(lines[i])));
    return learnMode ? relatedOrder(lines, todo, rank) : shuffle(todo);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lines, round.n]);
  // Lines played with a mistake (outside learning) come again at the end of the round.
  const [again, setAgain] = useState([]);
  useEffect(() => setAgain([]), [lines, round.n]);
  const queue = useMemo(() => [...order, ...again], [order, again]);
  const [hints, setHints] = useState(() => localStorage.getItem("drill.hints") !== "off");
  useEffect(() => localStorage.setItem("drill.hints", hints ? "on" : "off"), [hints]);
  const graded = useMemo(() => new Set(round.graded), [round.graded]);
  const [k, setK] = useState(0);
  const [step, setStep] = useState(0);
  const [wrong, setWrong] = useState(false);
  const [focus, setFocus] = useState(null);
  const [view, setView] = useState(null); // reviewing an earlier position: number of plies shown
  const missed = useRef(false); // a mistake in the current line (it then doesn't count as learned)
  const tally = useRef({ right: 0, wrong: 0, help: 0 }); // your moves in the current line, at the first attempt
  const rootRef = useRef(null);
  const boardRef = useRef(null);
  useNoShrink(rootRef);
  useEffect(() => {
    setFocus(null);
    setView(null);
    missed.current = false;
    tally.current = { right: 0, wrong: 0, help: 0 };
  }, [k]);
  const line = lines[queue[k]];
  const plies = useMemo(() => (line ? replay(line.sans) : []), [line]);
  const explained = useMemo(() => (line ? explainLine(line.sans) : []), [line]);
  const done = k >= queue.length;
  const atEnd = !done && step >= plies.length;
  const cur = plies[step];
  const awaitingMe = !done && !atEnd && mineAt(step, color);

  useEffect(() => {
    if (done || atEnd || awaitingMe || view != null) return; // paused while you look at an earlier move
    const t = setTimeout(() => setStep((s) => s + 1), OPP_DELAY);
    return () => clearTimeout(t);
  }, [done, atEnd, awaitingMe, step, k, view]);

  // A finished line counts as done for this round — unless you made a mistake in a
  // repetition: then it comes again later in the round, until you play it clean.
  useEffect(() => {
    if (!atEnd || !line) return;
    const id = lineId(line);
    if (missed.current && !learnMode) setAgain((a) => [...a, queue[k]]);
    else setRound((r) => (r.done.includes(id) ? r : { ...r, done: [...r.done, id] }));
    if (onLineDone) onLineDone(lineKey(color, line), !missed.current, { ...tally.current });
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
    const hinted = learnMode && hints;
    if (m.san === cur.san) {
      if (!wrong && !soft) tally.current[hinted ? "help" : "right"] += 1;
      // Played with the move shown: not graded, and the line isn't learned yet.
      if (hinted) missed.current = true;
      else if (!wrong && !graded.has(key)) grade(key, true);
      setWrong(false);
      setStep((s) => s + 1);
    } else if (!wrong) {
      if (!soft) {
        grade(key, false);
        missed.current = true;
        tally.current.wrong += 1;
      }
      setWrong(soft ? "soft" : true);
    }
  }

  function next() {
    setK((x) => x + 1);
    setStep(0);
    setWrong(false);
    requestAnimationFrame(() => bringIntoView(boardRef.current));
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
  // Trap lines look like any other line until you've played them out — except
  // while learning: then the opponent's mistake is pointed out when it happens.
  const trapAt = line.trap ? line.trap.at : null; // plies up to and including the mistake
  const mistakeShown = learnMode && trapAt != null && step >= trapAt;
  const trap = atEnd || mistakeShown ? line.trap : null;
  const punishNow = mistakeShown && step === trapAt && awaitingMe && !atEnd;
  const focusArrows = focus && atEnd ? focus.arrows : null;
  const showHint = learnMode && hints && awaitingMe && !wrong && !reviewing;
  const mistakeArrow = mistakeShown && !atEnd && !reviewing ? [{ orig: plies[trapAt - 1].from, dest: plies[trapAt - 1].to, brush: "red" }] : [];
  const shapes = reviewing
    ? []
    : (wrong || showHint) && cur
      ? [...mistakeArrow, { orig: cur.from, dest: cur.to, brush: "mine" }]
      : atEnd
        ? focusArrows || line.end?.arrows || []
        : mistakeArrow;
  const state = reviewing ? "review" : wrong === "soft" ? "you" : wrong ? "bad" : atEnd ? (missed.current && !learnMode ? "again" : "ok") : punishNow ? "punish" : awaitingMe ? "you" : "wait";
  const mistakeLabel = line.trap ? plyLabel(line.trap.at - 1, line.trap.mistake) : "";
  const mistakeShare = line.trap?.prompt?.match(/played in (\d+%) of club games/)?.[1];
  const doneCount = round.done.length;
  const comesAgain = atEnd && missed.current && !learnMode; // this line goes back into the round
  const pendingAgain = queue.length - Math.max(k + 1, order.length); // repeats still ahead in this round
  const reviewLabel = shownPly === 0 ? "the start position" : `the position after ${plyLabel(shownPly - 1, plies[shownPly - 1].san)}`;
  return (
    <div className="course-stepper" ref={rootRef}>
      <div className="cs-board" ref={boardRef}>
        <Board fen={fen} orientation={color} lastMove={shownPly > 0 ? [plies[shownPly - 1].from, plies[shownPly - 1].to] : null} movableColor={awaitingMe && !reviewing ? color : null} shapes={shapes} onMove={onMove} />
      </div>
      <div className="cs-side">
        <div className="dp">
          <div className="dp-top">
            <span className="dp-what">
              {byPasses && <span className={`dp-stage${round.stage ? " rep" : ""}`}>{round.stage ? `Repetition ${round.stage}` : "First pass"}</span>}
              Line <b>{Math.min(doneCount + (atEnd && !comesAgain ? 0 : 1), lines.length)}</b> of {lines.length}
              {sectionName && sectionName(line) && <span className="tag sec">{sectionName(line)}</span>}
              {trap && <span className="tag trap">⚔ trap line</span>}
              {pendingAgain > 0 && <span className="tag again" title="Lines with a mistake come again later in this round">↻ {pendingAgain} again</span>}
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
        {/* One box of steady height for whatever happens now, so nothing below it jumps. */}
        <div className={`drill-state ${state}${learnMode ? " learn" : ""}`}>
          {reviewing ? (
            <>
              <span className="ds-review">
                Looking at {reviewLabel}
                {!atEnd && " — the drill waits"}.
              </span>
              {!learnMode && shownPly > 0 && <span className="drill-why">{explained[shownPly - 1]}</span>}
              <span className="dr-actions">
                <button className="btn" onClick={() => setView(null)}>
                  {atEnd ? "Back to the final position" : "Back to the drill"}
                </button>
                <button className="btn ghost" onClick={() => analyse(color, plies.slice(0, step).map((p) => p.san), shownPly)}>
                  {analyseLabel}
                </button>
              </span>
            </>
          ) : wrong === "soft" ? (
            <>The line continues with {figurine(cur.san)} — play it to go on (other moves may be fine too; not counted as a miss).</>
          ) : wrong ? (
            <>✗ The move here is {figurine(cur.san)} — play it to continue.</>
          ) : atEnd && comesAgain ? (
            <>
              ↻ Line complete — with a mistake
              <span className="drill-why">It comes again later in this round; it counts once you play it without a mistake.</span>
            </>
          ) : atEnd ? (
            <>{line.trap ? "✓ Punished" : "✓ Line complete"}</>
          ) : punishNow ? (
            <>
              ⚔ {mistakeLabel}? is a mistake{mistakeShare ? ` (${mistakeShare} of club games)` : ""} — punish it
              <span className="drill-why">{showHint ? <>Play {figurine(cur.san)}: {line.trap.text}</> : "Find the move that wins."}</span>
            </>
          ) : showHint ? (
            <>
              Play {figurine(cur.san)}
              <span className="drill-why">{explained[step]}</span>
            </>
          ) : awaitingMe ? (
            <>Your move</>
          ) : (
            <span className="dots">Opponent is moving</span>
          )}
        </div>
        {learnMode && (
          <div className="drill-learn">
            <span className="muted">{byPasses ? "First pass: lines in related order, every move explained." : "Learning: lines in related order, every move explained."}</span>
            <button className="link-btn" onClick={() => setHints((h) => !h)}>
              {hints ? "Hide the moves (test myself)" : "Show the moves"}
            </button>
          </div>
        )}
        {learnMode && (
          <p className={`drill-explain${mistakeShown && shownPly === trapAt ? " mistake" : ""}`}>
            {shownPly === 0 ? (
              <span className="muted">Each move is explained here as it's played.</span>
            ) : mistakeShown && shownPly === trapAt ? (
              <>
                <b>{mistakeLabel}?</b> A mistake{mistakeShare ? `, played in ${mistakeShare} of club games` : ""} — it loses to what comes next. {explained[shownPly - 1]}
              </>
            ) : (
              <>
                <b>{plyLabel(shownPly - 1, plies[shownPly - 1].san)}</b> {explained[shownPly - 1]}
              </>
            )}
          </p>
        )}
        <div className="cs-moves drill-moves">
          {step === 0 ? (
            <span className="muted">The line starts from the initial position.</span>
          ) : (
            plies.slice(0, step).map((p, i) => (
              <button
                key={i}
                className={`cs-move${i + 1 === shownPly ? " cur" : ""}${mineAt(i, color) ? " mine" : ""}${(mistakeShown || atEnd) && trapAt === i + 1 ? " mistake" : ""}`}
                onClick={() => setView(i + 1 === step ? null : i + 1)}
                title="Look at this position again"
              >
                {i % 2 === 0 && <span className="mvt-n">{i / 2 + 1}.</span>}
                {figurine(p.san)}
                {(mistakeShown || atEnd) && trapAt === i + 1 && "?"}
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
                  <span className="ei-title">{learnMode ? `Why ${mistakeLabel}? loses` : `This was a trap line: why ${mistakeLabel} loses`}</span>
                  <span className="tag trap">⚔ {trap.motif}</span>
                </div>
                <p>{trap.text}</p>
              </div>
            ) : (
              <EndIdeas end={line.end} fen={fen} color={color} focused={focus} onFocus={setFocus} />
            )}
            <button className="btn primary next-line" onClick={next}>
              {k + 1 >= queue.length && !comesAgain ? "Finish round" : "Next line →"}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
