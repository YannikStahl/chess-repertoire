import { useEffect, useRef, useState } from "react";
import { Chess } from "chess.js";
import Board from "./Board.jsx";
import { figurine } from "../chess-utils.js";

const OPP_DELAY = 500; // opponent reply / solution playback pace

// In Lichess puzzles the FEN is before the opponent's setup move; you reply.
// Even ply indices (0,2,…) are the opponent's, odd (1,3,…) are yours.
function replay(puzzle) {
  const chess = new Chess(puzzle.fen);
  return puzzle.moves.map((uci) => {
    const before = chess.fen();
    const mv = chess.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci.slice(4) || undefined });
    return { uci, from: mv.from, to: mv.to, san: mv.san, before, after: chess.fen() };
  });
}

/**
 * Solve one puzzle from the set, then report the result.
 * props: puzzle, index, total, cycle, onRecord(id, correct, ms), onExit()
 */
export default function WoodpeckerSolver({ puzzle, index, total, cycle, onRecord, onExit }) {
  const [plies, setPlies] = useState(() => replay(puzzle));
  const [applied, setApplied] = useState(0);
  const [failed, setFailed] = useState(false);
  const failAtRef = useRef(0);
  const failMsRef = useRef(0);
  const startRef = useRef(0);

  // Reset for each new puzzle.
  useEffect(() => {
    setPlies(replay(puzzle));
    setApplied(0);
    setFailed(false);
    startRef.current = performance.now();
  }, [puzzle.id]);

  const solved = applied >= plies.length;
  const solverWhite = plies[0] ? plies[0].after.split(" ")[1] === "w" : true;
  const orientation = solverWhite ? "white" : "black";
  const fen = applied > 0 ? plies[applied - 1].after : puzzle.fen;
  const lastMove = applied > 0 ? [plies[applied - 1].from, plies[applied - 1].to] : null;
  const myTurn = !solved && !failed && applied % 2 === 1;

  // Auto-play opponent moves; during a reveal, play out the whole solution.
  useEffect(() => {
    if (solved) return;
    const isOpponent = applied % 2 === 0;
    if (failed || isOpponent) {
      const t = setTimeout(() => setApplied((a) => a + 1), OPP_DELAY);
      return () => clearTimeout(t);
    }
    // my turn (not failed) → wait for input
  }, [applied, failed, solved]);

  function handleMove(from, to) {
    if (!myTurn) return;
    if (from + to === plies[applied].uci.slice(0, 4)) {
      const nextApplied = applied + 1;
      if (nextApplied >= plies.length) {
        onRecord(puzzle.id, true, Math.round(performance.now() - startRef.current)); // advances to next puzzle
      } else {
        setApplied(nextApplied);
      }
    } else {
      failAtRef.current = applied;
      failMsRef.current = Math.round(performance.now() - startRef.current);
      setFailed(true);
    }
  }

  const shapes =
    failed && applied === failAtRef.current && plies[applied]
      ? [{ orig: plies[applied].from, dest: plies[applied].to, brush: "mine" }]
      : undefined;

  const done = cycle ? Object.keys(cycle.times).length : 0;

  return (
    <div className="drill-layout">
      <Board fen={fen} orientation={orientation} lastMove={lastMove} movableColor={myTurn ? orientation : null} shapes={shapes} onMove={handleMove} />
      <section className={`panel drill-card${failed ? " drill-wrong" : ""}`}>
        <header className="panel-head">
          <h2>Puzzle</h2>
          <span className="muted">
            {index + 1} / {total} · {done} solved
          </span>
        </header>

        {!failed ? (
          <p className="drill-prompt">{solverWhite ? "White" : "Black"} to play — find the tactic.</p>
        ) : (
          <>
            <p className="drill-prompt bad">✗ Missed. The move was {figurine(plies[failAtRef.current].san)}.</p>
            <p className="drill-note">Theme: {puzzle.themes.join(", ")} · rating {puzzle.rating}</p>
            {solved && <button className="add-move" onClick={() => onRecord(puzzle.id, false, failMsRef.current)}>Next</button>}
          </>
        )}

        <button className="tb-btn wp-exit" onClick={onExit}>Pause — back to dashboard</button>
      </section>
    </div>
  );
}
