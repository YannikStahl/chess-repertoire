import { useEffect, useMemo, useState } from "react";
import { Chess } from "chess.js";
import Board from "../Board.jsx";
import { START_FEN, figurine, toEpd, gradeSrs, newSrsItem, isDue } from "../../chess-utils.js";
import { movesText } from "./CourseBoards.jsx";

function replay(sans) {
  const chess = new Chess(START_FEN);
  return sans.map((san) => {
    const fenBefore = chess.fen();
    const m = chess.move(san);
    return { san: m.san, from: m.from, to: m.to, fenBefore, fenAfter: chess.fen() };
  });
}

const mineAt = (ply, color) => (color === "white" ? ply % 2 === 0 : ply % 2 === 1);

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

function EndIdeas({ end }) {
  if (!end) return null;
  return (
    <div className="end-ideas">
      <span className="group-label">Ideas in the final position</span>
      <p>{end.text}</p>
    </div>
  );
}

/** Step through one line; the final position shows its ideas and arrows. */
export function LineStepper({ line, color, onBack }) {
  const plies = useMemo(() => replay(line.sans), [line]);
  const [cur, setCur] = useState(plies.length);
  useEffect(() => {
    const onKey = (e) => {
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
  const shapes = useMemo(() => (atEnd ? line.end?.arrows || [] : []), [atEnd, line]);
  return (
    <div className="course-stepper">
      <div className="cs-board">
        <Board fen={fen} orientation={color} lastMove={cur > 0 ? [plies[cur - 1].from, plies[cur - 1].to] : null} movableColor={null} shapes={shapes} />
        <div className="game-board-tools">
          <button className="tb-btn" onClick={() => setCur(0)}>⏮</button>
          <button className="tb-btn" onClick={() => setCur((c) => Math.max(0, c - 1))}>◀</button>
          <button className="tb-btn" onClick={() => setCur((c) => Math.min(plies.length, c + 1))}>▶</button>
          <button className="tb-btn" onClick={() => setCur(plies.length)}>⏭</button>
          {onBack && <button className="tb-btn" onClick={onBack}>← All lines</button>}
        </div>
      </div>
      <div className="cs-side">
        <p className="cs-moves">
          {plies.map((p, i) => (
            <button key={i} className={`cs-move${i + 1 === cur ? " cur" : ""}${mineAt(i, color) ? " mine" : ""}`} onClick={() => setCur(i + 1)}>
              {i % 2 === 0 ? `${i / 2 + 1}.` : ""}
              {figurine(p.san)}
            </button>
          ))}
        </p>
        {atEnd ? <EndIdeas end={line.end} /> : <p className="muted">Step to the end of the line (→) to see its ideas.</p>}
      </div>
    </div>
  );
}

/** List of the packet's lines; click one to step through it. */
export function LineList({ lines, color, training }) {
  const [open, setOpen] = useState(null);
  if (open != null) return <LineStepper line={lines[open]} color={color} onBack={() => setOpen(null)} />;
  return (
    <ol className="course-line-list">
      {lines.map((l, i) => {
        const keys = lineKeys(l.sans, color);
        const learned = keys.filter((k) => training.items[k]?.reps > 0).length;
        return (
          <li key={i}>
            <button className="cl-item" onClick={() => setOpen(i)}>
              <span className="cl-moves">{movesText(l.sans)}</span>
              <span className="cl-meta">{learned === keys.length ? "✓" : `${learned}/${keys.length}`}</span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}

const OPP_DELAY = 550;

/** Play the packet's lines: the opponent's moves are automatic, recall yours. */
export function CourseDrill({ lines, color, training, onGrade, onFinish }) {
  // Lines with due (or new) positions first, then the rest.
  const order = useMemo(() => {
    const scored = lines.map((l, i) => {
      const keys = lineKeys(l.sans, color);
      const due = keys.filter((k) => !training.items[k] || isDue(training.items[k])).length;
      return { i, due, r: Math.random() };
    });
    return scored.sort((a, b) => (b.due > 0) - (a.due > 0) || a.r - b.r).map((x) => x.i);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lines, color]);
  const [k, setK] = useState(0);
  const [step, setStep] = useState(0);
  const [wrong, setWrong] = useState(false);
  const [score, setScore] = useState({ right: 0, wrong: 0 });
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
    if (m.san === cur.san) {
      if (!wrong) {
        onGrade(key, gradeSrs(training.items[key] || newSrsItem(), true));
        setScore((s) => ({ ...s, right: s.right + 1 }));
      }
      setWrong(false);
      setStep((s) => s + 1);
    } else if (!wrong) {
      onGrade(key, gradeSrs(training.items[key] || newSrsItem(), false));
      setScore((s) => ({ ...s, wrong: s.wrong + 1 }));
      setWrong(true);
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
    return (
      <div className="panel">
        <p className="drill-prompt ok">Packet complete ✓</p>
        <p className="muted">{score.right} correct, {score.wrong} missed across {order.length} lines.</p>
        <button className="add-move" onClick={() => { setK(0); setStep(0); setScore({ right: 0, wrong: 0 }); }}>Drill again</button>
      </div>
    );
  }
  const fen = step > 0 ? plies[step - 1].fenAfter : START_FEN;
  const shapes = wrong && cur ? [{ orig: cur.from, dest: cur.to, brush: "mine" }] : atEnd ? line.end?.arrows || [] : [];
  return (
    <div className="course-stepper">
      <div className="cs-board">
        <Board fen={fen} orientation={color} lastMove={step > 0 ? [plies[step - 1].from, plies[step - 1].to] : null} movableColor={awaitingMe ? color : null} shapes={shapes} onMove={onMove} />
      </div>
      <div className={`cs-side panel${wrong ? " drill-wrong" : ""}`}>
        <p className="muted">line {k + 1} / {order.length} · ✓ {score.right} ✗ {score.wrong}</p>
        {wrong ? (
          <p className="drill-prompt bad">✗ The repertoire move is {figurine(cur.san)} — play it to continue.</p>
        ) : awaitingMe ? (
          <p className="drill-prompt">Your move.</p>
        ) : atEnd ? (
          <p className="drill-prompt ok">Line complete</p>
        ) : (
          <p className="drill-prompt muted">…</p>
        )}
        <p className="drill-line-moves">{movesText(plies.slice(0, step).map((p) => p.san))}</p>
        {atEnd && (
          <>
            <EndIdeas end={line.end} />
            <button className="add-move" onClick={next}>Next line →</button>
          </>
        )}
      </div>
    </div>
  );
}
