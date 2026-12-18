import { useEffect, useMemo, useState } from "react";
import { Chess } from "chess.js";
import Board from "../Board.jsx";
import EngineSuggestions from "../EngineSuggestions.jsx";
import { MIN_GAMES, RareToggle } from "../Explorer.jsx";
import { api, LICHESS_TOKEN_KEY } from "../../api.js";
import { useEngine } from "../../useEngine.js";
import { START_FEN, START_EPD, toEpd, sideToMove, figurine, categoryMembership, setupMoveFromCats } from "../../chess-utils.js";
import { EndIdeas } from "../course/CourseLines.jsx";
import { positionAfter } from "../course/CourseBoards.jsx";
import PlanList from "../course/PlanList.jsx";
import "./board.css";

const EMPTY = [];
const plyLabel = (i, san) => `${Math.floor(i / 2) + 1}${i % 2 ? "…" : "."}${figurine(san)}`;

function replay(sans) {
  const chess = new Chess(START_FEN);
  const out = [];
  for (const s of sans) {
    try {
      const m = chess.move(s);
      out.push({ san: m.san, from: m.from, to: m.to, fen: chess.fen() });
    } catch {
      break;
    }
  }
  return out;
}

// The board position survives tab switches and app restarts (one per colour).
const saved = (color) => {
  try {
    return JSON.parse(localStorage.getItem(`board.${color}`) || "null") || { sans: [], cursor: 0 };
  } catch {
    return { sans: [], cursor: 0 };
  }
};

/**
 * Free board for the phone app: play any moves; arrows show your repertoire
 * move (gold) and the replies you've prepared (blue). Stockfish and the
 * Lichess explorer (masters / club games) on demand.
 */
export default function BoardView({ color, rep }) {
  const [history, setHistory] = useState(() => replay(saved(color).sans));
  const [cursor, setCursor] = useState(() => Math.min(saved(color).cursor, history.length));
  const [flipped, setFlipped] = useState(false);
  const [showRep, setShowRep] = useState(true);
  const [engineOn, setEngineOn] = useState(localStorage.getItem("board.engine") === "1");
  const [source, setSource] = useState(localStorage.getItem("board.engineSource") || "local");
  const [course, setCourse] = useState(null);

  useEffect(() => {
    localStorage.setItem(`board.${color}`, JSON.stringify({ sans: history.map((h) => h.san), cursor }));
  }, [color, history, cursor]);
  useEffect(() => localStorage.setItem("board.engine", engineOn ? "1" : "0"), [engineOn]);
  useEffect(() => localStorage.setItem("board.engineSource", source), [source]);
  useEffect(() => {
    api.getCourse(color).then(setCourse).catch(() => setCourse(null));
  }, [color]);

  const fen = cursor > 0 ? history[cursor - 1].fen : START_FEN;
  const epd = toEpd(fen);
  const node = rep?.positions?.[epd];
  const myTurn = sideToMove(epd) === color;
  const lastMove = cursor > 0 ? [history[cursor - 1].from, history[cursor - 1].to] : null;

  // Where the line left the repertoire (first move that isn't stored), if it did.
  const offAt = useMemo(() => {
    let prev = START_EPD;
    for (let i = 0; i < cursor; i++) {
      if (!rep?.positions?.[prev]?.moves.some((m) => m.san === history[i].san)) return i;
      prev = toEpd(history[i].fen);
    }
    return -1;
  }, [rep, history, cursor]);

  // Labels along the line (for set-up moves) and the labels of this position.
  const lineCats = useMemo(() => {
    if (!rep) return EMPTY;
    const cats = new Set(rep.positions[START_EPD]?.categories || []);
    for (let i = 0; i < cursor; i++) for (const c of rep.positions[toEpd(history[i].fen)]?.categories || []) cats.add(c);
    return [...cats];
  }, [rep, history, cursor]);
  const members = useMemo(() => (rep ? categoryMembership(rep) : new Map()), [rep]);
  const labels = useMemo(() => [...members.keys()].filter((c) => members.get(c).has(epd)).sort(), [members, epd]);

  const mine = (node?.moves || []).filter((m) => m.mine);
  const replies = (node?.moves || []).filter((m) => !m.mine);
  const setup = myTurn && !mine.length && offAt < 0 && rep ? setupMoveFromCats(rep, epd, lineCats) : null;

  // Course notes for positions where a course line ends.
  const endNotes = useMemo(() => {
    const m = new Map();
    for (const p of course?.packets || []) for (const l of p.lines) if (l.end) m.set(toEpd(positionAfter(l.sans).fen), l.end);
    return m;
  }, [course]);
  const endNote = endNotes.get(epd);

  const [focus, setFocus] = useState(null); // a middlegame plan shown on the board
  useEffect(() => setFocus(null), [fen]);
  const ev = useEngine(fen, 3, source, engineOn);
  const engineBest = useMemo(() => {
    const uci = ev?.available && ev.pvs?.[0]?.moves?.split(" ")[0];
    return uci ? { orig: uci.slice(0, 2), dest: uci.slice(2, 4), brush: "paleGreen" } : null;
  }, [ev]);

  const shapes = useMemo(() => {
    if (focus) return focus.arrows;
    const out = [];
    if (showRep) {
      for (const m of mine) out.push({ orig: m.uci.slice(0, 2), dest: m.uci.slice(2, 4), brush: "mine" });
      if (setup) out.push({ orig: setup.uci.slice(0, 2), dest: setup.uci.slice(2, 4), brush: "mine" });
      for (const m of replies) out.push({ orig: m.uci.slice(0, 2), dest: m.uci.slice(2, 4), brush: "rep" });
      if (endNote && !node?.moves?.length) out.push(...(endNote.arrows || []));
    }
    if (engineOn && engineBest && !out.some((a) => a.orig === engineBest.orig && a.dest === engineBest.dest)) out.push(engineBest);
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showRep, node, setup, endNote, engineOn, engineBest, focus]);

  function play(moveArg) {
    const chess = new Chess(fen);
    let m;
    try {
      m = chess.move(moveArg);
    } catch {
      return;
    }
    const next = history[cursor];
    if (next && next.san === m.san) return setCursor(cursor + 1); // keep the rest of the line
    setHistory([...history.slice(0, cursor), { san: m.san, from: m.from, to: m.to, fen: chess.fen() }]);
    setCursor(cursor + 1);
  }

  useEffect(() => {
    const onKey = (e) => {
      if (e.target.closest?.("input, textarea, select")) return;
      if (e.key === "ArrowLeft") setCursor((c) => Math.max(0, c - 1));
      else if (e.key === "ArrowRight") setCursor((c) => Math.min(history.length, c + 1));
      else return;
      e.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [history.length]);

  const orientation = flipped ? (color === "white" ? "black" : "white") : color;
  const inRep = (san) => !!node?.moves?.some((m) => m.san === san) || setup?.san === san;

  return (
    <main className="main board-view">
      <div className="bv-board">
        <Board fen={fen} orientation={orientation} lastMove={lastMove} movableColor="both" shapes={shapes} onMove={(f, t) => play({ from: f, to: t, promotion: "q" })} />
        <div className="bv-nav">
          <button className="nav-btn" onClick={() => setCursor(0)} title="Start">⏮</button>
          <button className="nav-btn" onClick={() => setCursor((c) => Math.max(0, c - 1))} title="Back">◀</button>
          <button className="nav-btn" onClick={() => setCursor((c) => Math.min(history.length, c + 1))} title="Forward">▶</button>
          <button className="nav-btn" onClick={() => setCursor(history.length)} title="End">⏭</button>
          <button className="nav-btn" onClick={() => setFlipped((f) => !f)} title="Flip board">⇅</button>
          <button className="nav-btn" onClick={() => { setHistory([]); setCursor(0); }} title="New line">↺</button>
        </div>
        <div className="bv-toggles">
          <button className={`chip-toggle${showRep ? " on" : ""}`} onClick={() => setShowRep((v) => !v)}>
            <i className="sw gold" /> repertoire
          </button>
          <button className={`chip-toggle${engineOn ? " on" : ""}`} onClick={() => setEngineOn((v) => !v)}>
            <i className="sw green" /> Stockfish
          </button>
          <span className="muted bv-legend">
            <i className="sw blue" /> prepared replies
          </span>
        </div>
      </div>

      <div className="bv-side">
        <div className="cs-moves bv-moves">
          {history.length === 0 ? (
            <span className="muted">Make a move on the board — or open a line from the course.</span>
          ) : (
            history.map((h, i) => (
              <button key={i} className={`cs-move${i + 1 === cursor ? " cur" : ""}${offAt >= 0 && i >= offAt && i < cursor ? " off" : ""}${i >= cursor ? " ahead" : ""}`} onClick={() => setCursor(i + 1)}>
                {i % 2 === 0 && <span className="mvt-n">{i / 2 + 1}.</span>}
                {figurine(h.san)}
              </button>
            ))
          )}
        </div>

        <section className="panel bv-rep">
          <header className="panel-head">
            <h2>Your repertoire</h2>
            <span className="muted">{color === "white" ? "♙ White" : "♟ Black"}</span>
          </header>
          {labels.length > 0 && (
            <div className="bv-labels">
              {labels.map((l) => (
                <span key={l} className="bv-label">{l}</span>
              ))}
            </div>
          )}
          {offAt >= 0 ? (
            <div className="bv-off">
              <p>
                Out of your repertoire since <b>{plyLabel(offAt, history[offAt].san)}</b>.
              </p>
              <button className="btn ghost" onClick={() => setCursor(offAt)}>
                ← Back to the last book position
              </button>
            </div>
          ) : myTurn ? (
            mine.length || setup ? (
              <div className="bv-moves-row">
                <span className="bv-k">Your move</span>
                {mine.map((m) => (
                  <button key={m.san} className="bv-mv mine" onClick={() => play(m.san)}>
                    {figurine(m.san)}
                  </button>
                ))}
                {setup && (
                  <button className="bv-mv mine" onClick={() => play(setup.san)} title={`from your ${setup.setup} set-up`}>
                    {figurine(setup.san)} <small>set-up</small>
                  </button>
                )}
              </div>
            ) : (
              <p className="muted">Your repertoire has no move here{cursor ? " — the line ends." : "."}</p>
            )
          ) : replies.length ? (
            <div className="bv-moves-row">
              <span className="bv-k">Prepared replies</span>
              {replies.map((m) => (
                <button key={m.san} className="bv-mv rep" onClick={() => play(m.san)}>
                  {figurine(m.san)}
                </button>
              ))}
            </div>
          ) : (
            <p className="muted">{cursor ? "Your line ends here — nothing prepared against other moves." : "Your repertoire starts with the opponent's first move."}</p>
          )}
          {/* line ends carry the course note as an annotation too: show it once, formatted */}
          {node?.annotation && !(endNote && offAt < 0 && /Your plan:/.test(node.annotation)) && <p className="bv-note">{node.annotation}</p>}
          {endNote && offAt < 0 && <EndIdeas end={endNote} fen={fen} color={color === "white" ? "white" : "black"} focused={focus} onFocus={setFocus} />}
        </section>

        {!(endNote && offAt < 0) && cursor >= 6 && (
          <section className="panel bv-plans">
            <PlanList fen={fen} color={color} focused={focus} onFocus={setFocus} title="Plans in this structure" />
          </section>
        )}

        {engineOn ? (
          <div className="bv-engine">
            <div className="bv-engine-src">
              {[
                ["local", "Stockfish on the phone"],
                ["cloud", "Lichess cloud"],
              ].map(([s, label]) => (
                <button key={s} className={source === s ? "on" : ""} onClick={() => setSource(s)}>
                  {label}
                </button>
              ))}
            </div>
            <EngineSuggestions fen={fen} ev={ev} source={source} onPlaySan={(san) => play(san)} inRepertoire={inRep} />
          </div>
        ) : (
          <section className="panel bv-engine-off">
            <span className="muted">Stockfish is off.</span>
            <button className="btn ghost" onClick={() => setEngineOn(true)}>
              Turn on
            </button>
          </section>
        )}

        <ExplorerPanel fen={fen} onPlay={play} inRep={inRep} />
      </div>
    </main>
  );
}

const DBS = [
  ["masters", "Masters"],
  ["lichess", "Club 1600–2000"],
];

function ExplorerPanel({ fen, onPlay, inRep }) {
  const [db, setDb] = useState(localStorage.getItem("board.db") || "masters");
  const [data, setData] = useState(null);
  const [token, setToken] = useState(localStorage.getItem(LICHESS_TOKEN_KEY) || "");
  const [draft, setDraft] = useState("");
  const [retry, setRetry] = useState(0);
  const [showRare, setShowRare] = useState(false);
  useEffect(() => localStorage.setItem("board.db", db), [db]);

  const needsToken = db === "lichess" && !token;
  useEffect(() => {
    if (needsToken) return;
    let live = true;
    setData(null);
    const t = setTimeout(() => api.explorer(fen, db).then((d) => live && setData(d)), 250);
    return () => {
      live = false;
      clearTimeout(t);
    };
  }, [fen, db, needsToken, token, retry]);

  const total = data && !data.unavailable ? data.white + data.draws + data.black : 0;
  function saveToken(e) {
    e.preventDefault();
    if (!draft.trim()) return;
    localStorage.setItem(LICHESS_TOKEN_KEY, draft.trim());
    setToken(draft.trim());
    setDraft("");
  }

  return (
    <section className="panel explorer bv-explorer">
      <header className="panel-head">
        <div className="bv-db">
          {DBS.map(([id, label]) => (
            <button key={id} className={db === id ? "on" : ""} onClick={() => setDb(id)}>
              {label}
            </button>
          ))}
        </div>
        {total > 0 && <span className="muted">{total.toLocaleString()} games</span>}
      </header>
      {data?.opening?.name && <p className="bv-opening">{data.opening.eco} · {data.opening.name}</p>}
      {needsToken ? (
        <form className="bv-token" onSubmit={saveToken}>
          <p className="muted">
            Club games need a free Lichess token: <a href="https://lichess.org/account/oauth/token/create?description=Repertoire+app" target="_blank" rel="noreferrer">create one</a> (no scopes needed) and paste it here. It stays on this phone.
          </p>
          <input className="sync-input mono" type="password" value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="lip_…" autoComplete="off" />
          <button className="btn" type="submit">Save</button>
        </form>
      ) : !data ? (
        <p className="empty">Loading…</p>
      ) : data.unavailable ? (
        <p className="empty">
          {data.status === 0
            ? "Offline — the explorer needs a connection."
            : data.status === 401 || data.status === 403
              ? "Lichess wants a token for this — add one under Club games."
              : `Lichess returned ${data.status}.`}{" "}
          <button className="link-btn" onClick={() => setRetry((r) => r + 1)}>Retry</button>
          {db === "lichess" && (data.status === 401 || data.status === 403) && (
            <button className="link-btn" onClick={() => { localStorage.removeItem(LICHESS_TOKEN_KEY); setToken(""); }}> Change token</button>
          )}
        </p>
      ) : data.moves.length === 0 ? (
        <p className="empty">No games from here.</p>
      ) : (
        <table className="explorer-table">
          <tbody>
            {data.moves.filter((m) => showRare || m.white + m.draws + m.black >= MIN_GAMES || inRep(m.san)).map((m) => {
              const n = m.white + m.draws + m.black;
              return (
                <tr key={m.san} className={inRep(m.san) ? "in-rep" : ""} onClick={() => onPlay(m.san)}>
                  <td className="ex-move">{figurine(m.san)}</td>
                  <td className="ex-games">{total ? `${Math.round((n / total) * 100)}%` : ""}</td>
                  <td className="ex-games">{n.toLocaleString()}</td>
                  <td className="ex-bar">
                    <div className="score-bar">
                      <div className="sb-w" style={{ width: `${(m.white / n) * 100}%` }} />
                      <div className="sb-d" style={{ width: `${(m.draws / n) * 100}%` }} />
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
      {data && !data.unavailable && data.moves && <RareToggle moves={data.moves} inRepertoire={inRep} show={showRare} onToggle={() => setShowRare((v) => !v)} />}
    </section>
  );
}
