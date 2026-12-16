import { useEffect, useRef, useState } from "react";
import { api } from "../api.js";
import WoodpeckerSolver from "./WoodpeckerSolver.jsx";

const fmt = (ms) => {
  const s = Math.round(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};
const stats = (c) => {
  const ids = Object.keys(c.times);
  return { total: ids.length, correct: ids.filter((id) => c.results[id]).length, ms: ids.reduce((a, id) => a + c.times[id], 0) };
};

export default function WoodpeckerView() {
  const [data, setData] = useState(null);
  const [saveState, setSaveState] = useState("saved");
  const [view, setView] = useState("dashboard");

  useEffect(() => {
    api.getWoodpecker().then(setData).catch(() => setData({ exists: false }));
  }, []);

  const saveTimer = useRef(null);
  function mutate(fn) {
    setData((prev) => {
      const next = structuredClone(prev);
      fn(next);
      setSaveState("saving");
      clearTimeout(saveTimer.current);
      saveTimer.current = setTimeout(() => api.saveWoodpecker(next).then(() => setSaveState("saved")).catch(() => setSaveState("error")), 600);
      return next;
    });
  }

  if (!data) return <div className="loading">Loading puzzles…</div>;

  if (data.exists === false || !data.puzzles) {
    return (
      <main className="main">
        <section className="panel games-empty" style={{ maxWidth: 620 }}>
          <h2>Woodpecker puzzles</h2>
          <p className="muted">No puzzle set yet. Generate one from the free Lichess database (one-time, ~1 GB download):</p>
          <pre className="wp-pre">{`# in backend/
curl -O https://database.lichess.org/lichess_db_puzzle.csv.zst
node ingest-puzzles.js --csv lichess_db_puzzle.csv.zst \\
  --count 100 --rating 1800 --band 100`}</pre>
          <p className="muted">Then restart the backend and reopen this tab. The default builds 100 puzzles around 1800, evenly spread across the tactical motifs.</p>
        </section>
      </main>
    );
  }

  const cycles = data.cycles || [];
  const active = cycles.length && !cycles[cycles.length - 1].finishedAt ? cycles[cycles.length - 1] : null;
  const remaining = active ? data.puzzles.filter((p) => !(p.id in active.times)) : [];

  function startCycle() {
    mutate((d) => d.cycles.push({ startedAt: new Date().toISOString(), finishedAt: null, times: {}, results: {} }));
    setView("solving");
  }

  function onRecord(id, correct, ms) {
    const c = data.cycles[data.cycles.length - 1];
    const willFinish = Object.keys(c.times).length + 1 >= data.puzzles.length;
    mutate((d) => {
      const cc = d.cycles[d.cycles.length - 1];
      cc.times[id] = ms;
      cc.results[id] = correct;
      if (willFinish) cc.finishedAt = new Date().toISOString();
    });
    if (willFinish) setView("dashboard");
  }

  if (view === "solving" && active && remaining.length) {
    return (
      <main className="main">
        <WoodpeckerSolver
          puzzle={remaining[0]}
          index={data.puzzles.length - remaining.length}
          total={data.puzzles.length}
          cycle={active}
          onRecord={onRecord}
          onExit={() => setView("dashboard")}
        />
      </main>
    );
  }

  // ---- dashboard ----
  const themeOf = Object.fromEntries(data.puzzles.map((p) => [p.id, p.theme]));
  const lastDone = [...cycles].reverse().find((c) => c.finishedAt);
  const themeAcc = {};
  if (lastDone) {
    for (const id of Object.keys(lastDone.times)) {
      const t = themeOf[id] || "?";
      (themeAcc[t] ||= { c: 0, n: 0 }).n++;
      if (lastDone.results[id]) themeAcc[t].c++;
    }
  }

  return (
    <main className="main wp-dash">
      <section className="panel">
        <header className="panel-head">
          <h2>Woodpecker</h2>
          <span className={`save save-${saveState}`}>{saveState === "saved" ? "saved" : saveState === "saving" ? "saving…" : "save failed"}</span>
        </header>
        <p className="muted">
          {data.puzzles.length} puzzles · rating {data.params?.rating}±{data.params?.band} · {data.params?.themes?.length} motifs · cycle {cycles.length + (active ? 0 : 1)}
        </p>
        {active ? (
          <button className="add-move" onClick={() => setView("solving")}>
            Resume cycle {cycles.length} — {remaining.length} left
          </button>
        ) : (
          <button className="add-move" onClick={startCycle}>Start cycle {cycles.length + 1}</button>
        )}
        <p className="conflict-hint">Solve the whole set each cycle, faster every time — same puzzles, building recognition.</p>
      </section>

      {cycles.some((c) => c.finishedAt || stats(c).total > 0) && (
        <section className="panel">
          <span className="group-label">Cycles</span>
          <table className="wp-cycles">
            <thead>
              <tr><th>#</th><th>Solved</th><th>Accuracy</th><th>Time</th><th>vs prev</th></tr>
            </thead>
            <tbody>
              {cycles.map((c, i) => {
                const s = stats(c);
                const prev = i > 0 ? stats(cycles[i - 1]) : null;
                const delta = prev && prev.ms ? s.ms - prev.ms : null;
                return (
                  <tr key={i} className={!c.finishedAt ? "wp-active" : ""}>
                    <td>{i + 1}{!c.finishedAt ? " ·" : ""}</td>
                    <td>{s.total}/{data.puzzles.length}</td>
                    <td>{s.total ? Math.round((s.correct / s.total) * 100) : 0}%</td>
                    <td>{fmt(s.ms)}</td>
                    <td className={delta == null ? "" : delta < 0 ? "wp-faster" : "wp-slower"}>
                      {delta == null ? "—" : `${delta < 0 ? "−" : "+"}${fmt(Math.abs(delta))}`}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </section>
      )}

      {lastDone && (
        <section className="panel">
          <span className="group-label">Accuracy by motif (cycle {cycles.indexOf(lastDone) + 1})</span>
          <ul className="wp-themes">
            {Object.entries(themeAcc).sort((a, b) => a[1].c / a[1].n - b[1].c / b[1].n).map(([t, v]) => (
              <li key={t}>
                <span className="wp-theme-name">{t}</span>
                <span className={`wp-theme-acc${v.c / v.n < 0.6 ? " weak" : ""}`}>{Math.round((v.c / v.n) * 100)}% ({v.c}/{v.n})</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}
