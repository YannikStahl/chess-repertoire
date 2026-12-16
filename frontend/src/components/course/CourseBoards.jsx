import { Fragment, useEffect, useMemo, useState } from "react";
import { Chess } from "chess.js";
import Board from "../Board.jsx";
import { START_FEN, figurine } from "../../chess-utils.js";

// Replay SAN moves from the start position. Returns { fen, last: [from,to] | null, ok }.
export function positionAfter(sans) {
  const chess = new Chess(START_FEN);
  let last = null;
  for (const s of sans) {
    try {
      const m = chess.move(s);
      last = [m.from, m.to];
    } catch {
      return { fen: chess.fen(), last, ok: false };
    }
  }
  return { fen: chess.fen(), last, ok: true };
}

// "1.e4 c5 2.c3" from SAN moves starting at ply `from` (0 = White's first move).
export function movesText(sans, from = 0) {
  return sans
    .map((s, k) => {
      const p = from + k;
      if (p % 2 === 0) return `${p / 2 + 1}.${figurine(s)}`;
      return k === 0 ? `${(p + 1) / 2}…${figurine(s)}` : figurine(s);
    })
    .join(" ");
}

/**
 * Moves as inline tokens: your own moves bright, the opponent's dimmed;
 * the first `faded` plies (shared with the previous line) are greyed out.
 */
export function MoveText({ sans, color, from = 0, faded = 0, className = "" }) {
  const mine = (p) => (color === "white" ? p % 2 === 0 : p % 2 === 1);
  return (
    <span className={`mvt ${className}`}>
      {sans.map((s, k) => {
        const p = from + k;
        const num = p % 2 === 0 ? `${p / 2 + 1}.` : k === 0 ? `${(p + 1) / 2}…` : "";
        const cls = `mvt-m${color && mine(p) ? " mine" : ""}${k < faded ? " same" : ""}`;
        return (
          <Fragment key={k}>
            <span className={cls}>
              {num && <span className="mvt-n">{num}</span>}
              {figurine(s)}
            </span>{" "}
          </Fragment>
        );
      })}
    </span>
  );
}

/** A static example position with idea arrows and a caption. */
export function ExampleBoard({ line, arrows, orientation, caption, size = 340 }) {
  const { fen, last } = useMemo(() => positionAfter(line || []), [line]);
  const shapes = useMemo(() => arrows || [], [arrows]);
  return (
    <figure className="example-board" style={{ maxWidth: size }}>
      <div className="eb-board">
        <Board fen={fen} orientation={orientation} lastMove={last} movableColor={null} shapes={shapes} />
      </div>
      <figcaption>
        {caption && <span className="ex-caption">{caption}</span>}
        <span className="ex-line">{movesText(line || [])}</span>
      </figcaption>
    </figure>
  );
}

const STEP_MS = 750;

/**
 * Find-the-move card. The board starts after `line` (+ the opponent's
 * tempting/mistaken move, already in `line`). The side to move must find
 * solution[0]; the rest of `solution` then plays out with arrows.
 */
export function Puzzle({ line, solution, orientation, prompt, explanation }) {
  const start = useMemo(() => positionAfter(line), [line]);
  const [phase, setPhase] = useState("solve"); // solve | wrong | playing | done
  const [result, setResult] = useState(null); // null | solved | missed | shown
  const [shown, setShown] = useState(0); // solution plies shown
  const toMove = start.fen.split(" ")[1] === "w" ? "white" : "black";

  const plies = useMemo(() => {
    const chess = new Chess(start.fen);
    const out = [];
    for (const s of solution) {
      try {
        const m = chess.move(s);
        out.push({ san: m.san, from: m.from, to: m.to, fen: chess.fen() });
      } catch {
        break;
      }
    }
    return out;
  }, [start.fen, solution]);

  useEffect(() => {
    if (phase !== "playing") return;
    if (shown >= plies.length) {
      setPhase("done");
      return;
    }
    const t = setTimeout(() => setShown((n) => n + 1), STEP_MS);
    return () => clearTimeout(t);
  }, [phase, shown, plies.length]);

  const fen = shown > 0 ? plies[shown - 1].fen : start.fen;
  const lastMove = shown > 0 ? [plies[shown - 1].from, plies[shown - 1].to] : start.last;
  const shapes = useMemo(() => {
    if (phase === "wrong" && plies[0]) return [{ orig: plies[0].from, dest: plies[0].to, brush: "green" }];
    if (phase === "solve" && start.last) return [{ orig: start.last[0], dest: start.last[1], brush: "red" }];
    return [];
  }, [phase, plies, start.last]);

  function onMove(from, to) {
    if (phase !== "solve" || !plies[0]) return;
    const chess = new Chess(start.fen);
    let m;
    try {
      m = chess.move({ from, to, promotion: "q" });
    } catch {
      return;
    }
    if (m.san === plies[0].san) {
      setResult((r) => r || "solved");
      setShown(1);
      setPhase("playing");
    } else {
      setResult((r) => r || "missed");
      setPhase("wrong");
    }
  }

  function reveal() {
    setResult((r) => r || "shown");
    setShown(0);
    setPhase("playing");
  }

  function reset() {
    setShown(0);
    setPhase("solve");
  }

  const side = toMove === "white" ? "White" : "Black";
  const status =
    phase === "solve"
      ? { cls: "todo", text: `${side} to move` }
      : phase === "wrong"
        ? { cls: "bad", text: "✗ Not that one" }
        : result === "solved"
          ? { cls: "ok", text: "✓ Found it" }
          : { cls: "info", text: "Solution" };

  return (
    <article className={`puzzle-card pz-${phase}`}>
      <div className="pz-board">
        <Board fen={fen} orientation={orientation} lastMove={lastMove} movableColor={phase === "solve" ? toMove : null} shapes={shapes} onMove={onMove} />
      </div>
      <div className="pz-body">
        <div className="pz-top">
          <span className={`pz-status ${status.cls}`}>{status.text}</span>
          {phase === "playing" && <span className="muted">playing it out…</span>}
        </div>
        <p className="pz-prompt">{prompt}</p>
        <p className="pz-line">
          <MoveText sans={line} />
        </p>
        {phase === "wrong" && <p className="pz-hint">The green arrow shows the move that works.</p>}
        {(phase === "playing" || phase === "done") && (
          <div className="pz-solution">
            <MoveText sans={plies.slice(0, Math.max(shown, 1)).map((p) => p.san)} from={line.length} color={toMove} />
          </div>
        )}
        {phase === "done" && <p className="pz-expl">{explanation}</p>}
        <div className="pz-actions">
          {phase === "solve" && (
            <button className="btn ghost" onClick={reveal}>Show solution</button>
          )}
          {phase === "wrong" && (
            <>
              <button className="btn" onClick={reset}>Try again</button>
              <button className="btn ghost" onClick={reveal}>Play it out</button>
            </>
          )}
          {phase === "done" && (
            <button className="btn ghost" onClick={reset}>↺ Reset</button>
          )}
        </div>
      </div>
    </article>
  );
}
