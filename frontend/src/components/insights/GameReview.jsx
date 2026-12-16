import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Chess } from "chess.js";
import Board from "../Board.jsx";
import { api } from "../../api.js";
import { START_FEN, figurine } from "../../chess-utils.js";
import { GLYPH, TYPE_LABELS, MOTIF_LABELS, HOW_LABELS, PHASES, moveLabel, fmtDate } from "./stats.js";
import { CLASS_LABEL } from "./sections.jsx";

const JUDGEMENT = ["", "Inaccuracy", "Mistake", "Blunder"];

function replay(sans) {
  const chess = new Chess(START_FEN);
  return sans.map((san) => {
    const m = chess.move(san);
    return { san: m.san, from: m.from, to: m.to, fen: chess.fen() };
  });
}

function squaresOf(fen, san) {
  if (!san) return null;
  try {
    const m = new Chess(fen).move(san);
    return { orig: m.from, dest: m.to };
  } catch {
    return null;
  }
}

const clock = (ds) => {
  if (ds == null) return "—";
  const s = ds / 10;
  const m = Math.floor(s / 60);
  return `${m}:${(s - m * 60).toFixed(s < 20 ? 1 : 0).padStart(s < 20 ? 4 : 2, "0")}`;
};

/**
 * Replay one analysed chess.com game. The cursor is the position *before*
 * a move, so a mistake is shown as the position you faced, with your move
 * (red) and the engine's move (green).
 */
export default function GameReview({ id, ply, onBack, onOpenInEditor }) {
  const [g, setG] = useState(null);
  const [err, setErr] = useState("");
  const [cursor, setCursor] = useState(ply ?? 0);
  const [arrows, setArrows] = useState(true);

  useEffect(() => {
    api.chesscomGame(id).then(setG).catch((e) => setErr(e.message));
  }, [id]);

  const plies = useMemo(() => (g ? replay(g.sans) : []), [g]);
  const n = plies.length;
  // Until the game has loaded, `plies` is empty while the cursor may already
  // point at the requested mistake.
  const fen = cursor > 0 && plies[cursor - 1] ? plies[cursor - 1].fen : START_FEN;

  useEffect(() => {
    function onKey(e) {
      const t = e.target;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable)) return;
      if (e.key === "ArrowLeft") setCursor((c) => Math.max(0, c - 1));
      else if (e.key === "ArrowRight") setCursor((c) => Math.min(n, c + 1));
      else if (e.key === "Escape") onBack();
      else return;
      e.preventDefault();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [n, onBack]);

  const errAt = useMemo(() => new Map((g?.d?.errs || []).map((e) => [e.p, e])), [g]);
  const myParity = g?.color === "white" ? 0 : 1;
  const j = g?.judg ? g.judg[cursor] || 0 : 0;

  const shapes = useMemo(() => {
    if (!g || !arrows || cursor >= n || !j) return [];
    const out = [{ orig: plies[cursor].from, dest: plies[cursor].to, brush: "red" }];
    const best = squaresOf(fen, g.bestSan?.[cursor]);
    if (best && g.bestSan[cursor] !== g.sans[cursor]) out.push({ ...best, brush: "green" });
    return out;
  }, [g, arrows, cursor, n, j, plies, fen]);

  if (err) return <div className="review"><button className="tb-btn" onClick={onBack}>← Back</button><p className="empty">Couldn't load the game: {err}</p></div>;
  if (!g) return <div className="loading">Loading game…</div>;

  const lastMove = cursor > 0 ? [plies[cursor - 1].from, plies[cursor - 1].to] : null;
  const mine = cursor < n && cursor % 2 === myParity;
  const e = errAt.get(cursor);
  const clkBefore = cursor < n ? (cursor >= 2 ? g.clk[cursor - 2] : g.base ? g.base * 10 : null) : null;
  const spent = cursor < n && clkBefore != null && g.clk[cursor] != null ? clkBefore + (g.inc || 0) * 10 - g.clk[cursor] : null;

  return (
    <div className="review">
      <header className="review-head">
        <button className="tb-btn" onClick={onBack} title="Back to the dashboard (Esc)">← Back</button>
        <div className="rv-title">
          <strong>{g.color === "white" ? "♙" : "♟"} vs {g.opp}</strong> <span className="muted">({g.oppRating})</span>
          <span className={`res res-${g.result}`}>{g.result === "win" ? "Won" : g.result === "loss" ? "Lost" : "Draw"}</span>
          <span className="muted">
            {(HOW_LABELS[g.how] || g.how).toLowerCase()} · {CLASS_LABEL[g.tclass]} {g.tc} · {fmtDate(g.end)} · {g.opening}
          </span>
        </div>
        <a className="tb-btn" href={g.url} target="_blank" rel="noreferrer">chess.com ↗</a>
      </header>

      <div className="review-body">
        <div className="board-col">
          <Board fen={fen} orientation={g.color} lastMove={lastMove} movableColor={null} shapes={shapes} />
          <div className="game-board-tools">
            <button className="tb-btn" onClick={() => setCursor(0)}>⏮</button>
            <button className="tb-btn" onClick={() => setCursor((c) => Math.max(0, c - 1))}>◀</button>
            <button className="tb-btn" onClick={() => setCursor((c) => Math.min(n, c + 1))}>▶</button>
            <button className="tb-btn" onClick={() => setCursor(n)}>⏭</button>
            <button className={`tb-btn${arrows ? " on" : ""}`} onClick={() => setArrows((v) => !v)} title="Hide the arrows to find the better move yourself">
              Arrows: {arrows ? "on" : "off"}
            </button>
            <span className="muted">{g.evalText ? g.evalText[cursor] : ""}</span>
          </div>
        </div>

        <div className="review-side">
          {g.analysed ? (
            <EvalGraph wp={g.wp} judg={g.judg} sans={g.sans} myParity={myParity} cursor={cursor} onSeek={setCursor} />
          ) : (
            <p className="empty">{g.error ? `Analysis failed: ${g.error}` : "Not analysed yet — it's in the queue."}</p>
          )}

          <section className="panel rv-info">
            {cursor >= n ? (
              <p>
                End of game: {g.result === "win" ? "you won" : g.result === "loss" ? "you lost" : "draw"} ({(HOW_LABELS[g.how] || g.how).toLowerCase()}).
              </p>
            ) : (
              <>
                <div className="rv-move">
                  <span className={`rv-san j${j}`}>
                    {figurine(moveLabel(cursor, g.sans[cursor]))}
                    {GLYPH[j]}
                  </span>
                  <span className="muted">{mine ? "your move" : "opponent's move"}</span>
                  {j > 0 && <span className={`rv-judg j${j}`}>{JUDGEMENT[j]}</span>}
                  {g.wp && (
                    <span className="muted">
                      your winning chance {Math.round(g.wp[cursor])}% → {Math.round(g.wp[cursor + 1])}%
                    </span>
                  )}
                </div>
                {e && e.t && (
                  <p className="rv-type">
                    {TYPE_LABELS[e.t]}
                    {e.mo && e.mo.length ? ` (${e.mo.map((m) => MOTIF_LABELS[m].toLowerCase()).join(", ")})` : ""}
                    {e.ftp ? " — right after the opponent's own error" : ""}. {PHASES[e.ph]}.
                  </p>
                )}
                {j > 0 && g.bestSan?.[cursor] && (
                  <p>
                    Better: <strong>{figurine(g.bestSan[cursor])}</strong>
                    {g.pvSan?.[cursor]?.length > 1 && <span className="muted"> — {pvText(g.pvSan[cursor], cursor)}</span>}
                  </p>
                )}
                {j > 0 && g.pvSan?.[cursor + 1]?.length > 0 && (
                  <p>
                    After {figurine(g.sans[cursor])}: <span className="muted">{pvText(g.pvSan[cursor + 1], cursor + 1)}</span>
                  </p>
                )}
                {clkBefore != null && (
                  <p className="muted">
                    Clock before the move {clock(clkBefore)}{spent != null ? ` · spent ${(Math.max(0, spent) / 10).toFixed(1)}s` : ""}
                  </p>
                )}
              </>
            )}
            <button className="tb-btn" onClick={() => onOpenInEditor(g.color, g.sans.slice(0, cursor))} title="Open this position in the repertoire editor">
              Open position in editor
            </button>
          </section>

          <ReviewMoves sans={g.sans} judg={g.judg} myParity={myParity} cursor={cursor} onGoTo={setCursor} />
        </div>
      </div>
    </div>
  );
}

// SAN line starting at ply `from`, with move numbers.
function pvText(sans, from) {
  return sans
    .map((s, k) => {
      const p = from + k;
      if (p % 2 === 0) return `${p / 2 + 1}.${figurine(s)}`;
      return k === 0 ? `${(p + 1) / 2}…${figurine(s)}` : figurine(s);
    })
    .join(" ");
}

function ReviewMoves({ sans, judg, myParity, cursor, onGoTo }) {
  const curRef = useRef(null);
  useEffect(() => {
    if (curRef.current) curRef.current.scrollIntoView({ block: "nearest" });
  }, [cursor]);
  const rows = [];
  for (let i = 0; i < sans.length; i += 2) rows.push(i);
  // Highlight the move about to be played (the cursor position's next move).
  const Cell = ({ i }) => {
    if (i >= sans.length) return <span className="ml-move ml-empty" />;
    const j = judg ? judg[i] : 0;
    return (
      <button ref={cursor === i ? curRef : null} className={`ml-move${cursor === i ? " cur" : ""}${i % 2 === myParity ? "" : " rv-theirs"}`} onClick={() => onGoTo(i)}>
        {figurine(sans[i])}
        {j > 0 && <span className={`rv-glyph j${j}`}>{GLYPH[j]}</span>}
      </button>
    );
  };
  return (
    <section className="panel movelist-panel">
      <header className="panel-head">
        <h2>Moves</h2>
        <span className="muted">opponent's moves dimmed · click a move to see the position before it</span>
      </header>
      <ol className="movelist">
        {rows.map((i) => (
          <li key={i} className="ml-row">
            <span className="ml-num">{i / 2 + 1}.</span>
            <Cell i={i} />
            <Cell i={i + 1} />
          </li>
        ))}
      </ol>
    </section>
  );
}

/** Your winning chance over the game; your mistakes / blunders marked. */
function EvalGraph({ wp, judg, sans, myParity, cursor, onSeek }) {
  const ref = useRef(null);
  const [w, setW] = useState(480);
  const [hover, setHover] = useState(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setW(Math.max(200, entry.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const H = 120;
  const pad = { l: 8, r: 34, t: 8, b: 8 };
  const n = wp.length - 1;
  const x = (i) => pad.l + (n ? i / n : 0) * (w - pad.l - pad.r);
  const y = (v) => pad.t + (1 - v / 100) * (H - pad.t - pad.b);
  const line = wp.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join("");
  const area = `${line}L${x(n)},${y(0)}L${x(0)},${y(0)}Z`;
  const marks = [];
  for (let i = 0; i < n; i++) if (i % 2 === myParity && judg[i] >= 2) marks.push(i);

  const posFromEvent = (ev) => {
    const r = ev.currentTarget.getBoundingClientRect();
    const fx = (ev.clientX - r.left - pad.l) / (w - pad.l - pad.r);
    return Math.max(0, Math.min(n, Math.round(fx * n)));
  };
  const hv = hover ?? null;
  return (
    <div className="eval-graph" ref={ref}>
      <svg
        width={w}
        height={H}
        role="img"
        aria-label="Your winning chance over the game"
        onPointerMove={(ev) => setHover(posFromEvent(ev))}
        onPointerLeave={() => setHover(null)}
        onClick={(ev) => onSeek(posFromEvent(ev))}
      >
        <rect x={pad.l} y={pad.t} width={w - pad.l - pad.r} height={H - pad.t - pad.b} className="eg-bg" />
        <path d={area} className="eg-area" />
        <line x1={pad.l} x2={w - pad.r} y1={y(50)} y2={y(50)} className="eg-ref" />
        <text x={w - pad.r + 4} y={y(50) + 4} className="eg-ref-label">50%</text>
        <path d={line} className="eg-line" />
        <line x1={x(cursor)} x2={x(cursor)} y1={pad.t} y2={H - pad.b} className="eg-cursor" />
        {marks.map((i) => (
          <circle
            key={i}
            cx={x(i + 1)}
            cy={y(wp[i + 1])}
            r={5}
            className={`eg-mark j${judg[i]}`}
            onClick={(ev) => {
              ev.stopPropagation();
              onSeek(i);
            }}
          >
            <title>{`${moveLabel(i, sans[i])}${GLYPH[judg[i]]}`}</title>
          </circle>
        ))}
        {hv != null && <line x1={x(hv)} x2={x(hv)} y1={pad.t} y2={H - pad.b} className="eg-cross" />}
      </svg>
      <div className="eg-readout">
        {hv != null ? (
          <>
            <strong>{Math.round(wp[hv])}%</strong>{" "}
            <span className="muted">{hv === 0 ? "start" : `after ${figurine(moveLabel(hv - 1, sans[hv - 1]))}`}</span>
          </>
        ) : (
          <span className="muted">Your winning chance · ● = your mistakes (orange) and blunders (red) — click to jump</span>
        )}
      </div>
    </div>
  );
}
