import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { api } from "../../api.js";
import { applyFilters, mistakeStats, TIME_CLASSES } from "./stats.js";
import { ResultsSection, ColorSection, MistakesSection, WorstSection, OpeningsSection, PrepSection, EndingsSection, GamesSection, CLASS_LABEL } from "./sections.jsx";
import GameReview from "./GameReview.jsx";
import "./insights.css";

const PERIODS = [
  { days: 30, label: "30 days" },
  { days: 90, label: "3 months" },
  { days: 365, label: "1 year" },
  { days: 0, label: "All time" },
];
const DEPTHS = [
  // Stockfish 19 lite, per position on one core.
  { nodes: 35000, label: "Fast (≈ depth 12, 0.1 s)" },
  { nodes: 65000, label: "Normal (≈ depth 14, 0.16 s)" },
  { nodes: 200000, label: "Deep (≈ depth 16, 0.5 s)" },
];
const RANGES = [
  { months: 0, label: "Whole history" },
  { months: 24, label: "Last 2 years" },
  { months: 12, label: "Last year" },
  { months: 6, label: "Last 6 months" },
  { months: 3, label: "Last 3 months" },
];

function ago(iso) {
  if (!iso) return "never";
  const m = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (m < 1) return "just now";
  if (m < 60) return `${m} min ago`;
  if (m < 48 * 60) return `${Math.round(m / 60)} h ago`;
  return `${Math.round(m / 1440)} days ago`;
}

/**
 * Insights: your chess.com games, synced and engine-analysed by the backend.
 * props: onOpenInEditor(color, sans) – jump to a position in the repertoire editor
 */
export default function InsightsView({ onOpenInEditor }) {
  const [status, setStatus] = useState(null);
  const [games, setGames] = useState(null);
  const [error, setError] = useState("");
  const [filters, setFilters] = useState({ days: 365, tclass: "all", rated: false });
  const [review, setReview] = useState(null); // { id, ply }
  const lastLoad = useRef({ analysed: -1, games: -1, at: 0 });
  const mainRef = useRef(null);
  const scrollRef = useRef(0);
  const autoSynced = useRef(false);

  const reload = useCallback(() => {
    return api
      .chesscomGames()
      .then((d) => {
        setGames(d.games);
        setStatus(d.status);
        lastLoad.current = { analysed: d.status.analysis.analysed, games: d.status.games, at: Date.now() };
        setError("");
      })
      .catch((e) => setError(`Insights API unreachable (${e.message}) — restart the backend to enable it.`));
  }, []);

  useEffect(() => {
    reload();
  }, [reload]);

  // Pull new games when the last sync is over an hour old.
  useEffect(() => {
    if (!status || autoSynced.current || !status.settings.username) return;
    autoSynced.current = true;
    const stale = !status.lastSync || Date.now() - new Date(status.lastSync).getTime() > 3600_000;
    if (stale && !status.sync.running) api.chesscomSync().then(setStatus).catch(() => {});
  }, [status]);

  // Poll while syncing / analysing; refresh the stats as analysis progresses.
  const busy = !!status && (status.sync.running || status.analysis.running);
  useEffect(() => {
    if (!busy) return;
    const t = setInterval(() => api.chesscomStatus().then(setStatus).catch(() => {}), 2500);
    return () => clearInterval(t);
  }, [busy]);
  useEffect(() => {
    if (!status) return;
    const L = lastLoad.current;
    const changed = status.analysis.analysed !== L.analysed || status.games !== L.games;
    if (!changed) return;
    const due = !busy || status.games !== L.games || (status.analysis.analysed - L.analysed >= 10 && Date.now() - L.at > 15000);
    if (due) reload();
  }, [status, busy, reload]);

  const filtered = useMemo(() => (games ? applyFilters(games, { ...filters, color: "both" }) : []), [games, filters]);
  const ms = useMemo(() => mistakeStats(filtered), [filtered]);
  const classes = useMemo(() => TIME_CLASSES.filter((c) => games?.some((g) => g.tclass === c)), [games]);

  function openGame(id, ply) {
    scrollRef.current = mainRef.current ? mainRef.current.scrollTop : 0;
    setReview({ id, ply });
  }
  const closeReview = useCallback(() => {
    setReview(null);
    requestAnimationFrame(() => mainRef.current && (mainRef.current.scrollTop = scrollRef.current));
  }, []);

  if (error && !status) return <main className="main"><p className="empty games-empty">{error}</p></main>;
  if (!status || !games) return <div className="loading">Loading insights…</div>;

  if (!status.settings.username) return <main className="main"><Setup onDone={(s) => { setStatus(s); api.chesscomSync().then(setStatus); }} /></main>;

  const analysedInFilter = filtered.filter((g) => g.d).length;

  return (
    <main className="main insights" ref={mainRef}>
      {review && <GameReview key={review.id + ":" + review.ply} id={review.id} ply={review.ply} onBack={closeReview} onOpenInEditor={onOpenInEditor} />}
      <div className="ins-dashboard" hidden={!!review}>
        <AccountBar status={status} setStatus={setStatus} onReset={() => { setGames([]); reload(); }} />

        <div className="ins-filters">
          <div className="seg">
            {PERIODS.map((p) => (
              <button key={p.days} className={filters.days === p.days ? "on" : ""} onClick={() => setFilters((f) => ({ ...f, days: p.days }))}>
                {p.label}
              </button>
            ))}
          </div>
          <div className="seg">
            {["all", ...classes].map((c) => (
              <button key={c} className={filters.tclass === c ? "on" : ""} onClick={() => setFilters((f) => ({ ...f, tclass: c }))}>
                {c === "all" ? "All time controls" : CLASS_LABEL[c]}
              </button>
            ))}
          </div>
          <label className="ins-check">
            <input type="checkbox" checked={filters.rated} onChange={(e) => setFilters((f) => ({ ...f, rated: e.target.checked }))} /> Rated only
          </label>
          <span className="muted">
            {filtered.length} games · {analysedInFilter} analysed
          </span>
        </div>

        {filtered.length === 0 ? (
          <p className="empty games-empty">{games.length ? "No games match these filters." : status.sync.running ? "Importing your games…" : "No games imported yet — press Sync."}</p>
        ) : (
          <div className="ins-grid">
            <div className="ins-stack">
              <ResultsSection games={filtered} />
              <EndingsSection games={filtered} />
            </div>
            <ColorSection games={filtered} tclass={filters.tclass} />
            <MistakesSection ms={ms} />
            <WorstSection ms={ms} onOpen={openGame} />
            <OpeningsSection games={filtered} />
            <PrepSection games={filtered} onOpenInEditor={onOpenInEditor} />
            <GamesSection games={filtered} onOpen={openGame} />
          </div>
        )}
      </div>
    </main>
  );
}

function Setup({ onDone }) {
  const [name, setName] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  async function connect() {
    if (!name.trim()) return;
    setBusy(true);
    try {
      onDone(await api.chesscomSettings({ username: name.trim() }));
    } catch (e) {
      setErr(e.message);
      setBusy(false);
    }
  }
  return (
    <section className="panel games-empty ins-setup">
      <h2>Analyse your chess.com games</h2>
      <p className="muted">
        Enter your chess.com username. Your games are imported from chess.com's public archive, then analysed here with Stockfish in the background (newest games first) to find where you lose points: by color, opening, game phase, clock, and kind of mistake.
      </p>
      <div className="cat-add">
        <input className="cat-input" placeholder="chess.com username" value={name} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === "Enter" && connect()} autoFocus />
        <button className="cat-btn" onClick={connect} disabled={busy}>Import games</button>
      </div>
      {err && <p className="empty add-game-error">{err}</p>}
    </section>
  );
}

function AccountBar({ status, setStatus, onReset }) {
  const s = status.settings;
  const [name, setName] = useState(s.username);
  const [err, setErr] = useState("");
  useEffect(() => setName(s.username), [s.username]);
  const a = status.analysis;
  const sy = status.sync;
  const total = a.analysed + a.remaining + a.failed;
  const done = a.analysed + a.failed;

  async function save(patch) {
    try {
      setStatus(await api.chesscomSettings(patch));
      setErr("");
    } catch (e) {
      setErr(e.message);
    }
  }
  async function switchAccount() {
    if (!name.trim() || name.trim().toLowerCase() === s.username.toLowerCase()) return;
    if (!window.confirm(`Switch to "${name.trim()}"? The imported games and their analysis for ${s.username} are deleted.`)) return;
    await save({ username: name.trim() });
    onReset();
    setStatus(await api.chesscomSync());
  }
  const act = (fn) => fn().then(setStatus).catch((e) => setErr(e.message));

  return (
    <section className="panel ins-account">
      <div className="acc-row">
        <span className="acc-brand">chess.com</span>
        <input className="cat-input acc-name" value={name} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === "Enter" && switchAccount()} />
        {name.trim().toLowerCase() !== s.username.toLowerCase() && (
          <button className="tb-btn" onClick={switchAccount}>Switch account</button>
        )}
        <span className="muted">
          {status.games} games · synced {ago(status.lastSync)}
        </span>
        <button className="tb-btn" disabled={sy.running} onClick={() => act(api.chesscomSync)}>
          {sy.running ? `Importing… ${sy.done}/${sy.total || "?"} months` : "Sync now"}
        </button>
        {sy.error && <span className="acc-error">Sync failed: {sy.error}</span>}
      </div>
      <div className="acc-row">
        <span className="acc-label">Engine analysis</span>
        <span className="acc-progress" title={`${a.analysed} analysed, ${a.remaining} to go${a.failed ? `, ${a.failed} failed` : ""}`}>
          <span className="acc-progress-fill" style={{ width: `${total ? (done / total) * 100 : 0}%` }} />
        </span>
        <span className="muted">
          {a.analysed} / {total} games
          {a.running && a.etaMin != null ? ` · about ${a.etaMin < 90 ? `${a.etaMin} min` : `${Math.round(a.etaMin / 60)} h`} left` : ""}
          {a.running && a.etaMin == null ? " · starting…" : ""}
        </span>
        {a.running ? (
          <button className="tb-btn" disabled={a.stopping} onClick={() => act(() => api.chesscomAnalysis("stop"))}>
            {a.stopping ? "Pausing…" : "Pause"}
          </button>
        ) : (
          a.remaining > 0 && (
            <button className="tb-btn" onClick={() => act(() => api.chesscomAnalysis("start"))}>Analyse {a.remaining} games</button>
          )
        )}
        <label className="acc-opt" title="Search size per position. Deeper is more reliable but slower.">
          Depth{" "}
          <select value={s.nodes} onChange={(e) => save({ nodes: +e.target.value })}>
            {DEPTHS.map((d) => (
              <option key={d.nodes} value={d.nodes}>{d.label}</option>
            ))}
            {!DEPTHS.some((d) => d.nodes === s.nodes) && <option value={s.nodes}>{s.nodes} nodes</option>}
          </select>
        </label>
        <label className="acc-opt" title="Engine processes running in parallel (CPU cores). Applies the next time analysis starts.">
          Cores{" "}
          <select value={s.workers} onChange={(e) => save({ workers: +e.target.value })}>
            {[1, 2, 3, 4, 6, 8].map((k) => (
              <option key={k} value={k}>{k}</option>
            ))}
          </select>
        </label>
        <label className="acc-opt" title="How far back to import games from chess.com.">
          Import{" "}
          <select value={s.sinceMonths} onChange={(e) => save({ sinceMonths: +e.target.value })}>
            {RANGES.map((r) => (
              <option key={r.months} value={r.months}>{r.label}</option>
            ))}
          </select>
        </label>
      </div>
      {(a.error || err) && <p className="acc-error">{a.error || err}</p>}
      {!status.engineAvailable && <p className="acc-error">Stockfish wasn't found on the server, so games can't be analysed.</p>}
    </section>
  );
}
