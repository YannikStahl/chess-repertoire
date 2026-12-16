// chess.com game insights: sync state, the background analysis queue, and the
// data the Insights view reads. Everything lives in DATA_DIR/chesscom/ —
// derived, re-fetchable data, so it's kept out of the data repo's git history.
import { promises as fs } from "fs";
import os from "os";
import path from "path";
import { listArchives, fetchArchive, toRecord, openingFromUrl } from "./chesscom.js";
import { Engine, findEngineScript } from "./engine-pool.js";
import { analyzeGame, derive, gameDetail, walkPrep, DERIVE_VERSION } from "./game-analysis.js";

const DEFAULT_SETTINGS = {
  username: "",
  nodes: 65000, // Stockfish 19 lite: ≈ depth 14, ~160 ms per position per worker
  workers: Math.max(1, Math.min(3, os.cpus().length - 1)),
  sinceMonths: 0, // 0 = whole history
  autoAnalyze: true,
};

let dir;
let state; // { settings, archives: { "2026/11": { fetchedAt, complete } }, lastSync }
let games = []; // records, newest first
let byId = new Map();
let analysis = {}; // id → { v, nodes, ev, best, pv, d } | { error }
const prepCache = new Map(); // id → { key, prep }

const status = {
  sync: { running: false, done: 0, total: 0, added: 0, error: null },
  analysis: { running: false, error: null, startedAt: null, doneSinceStart: 0 },
};
let stopRequested = false;
let engines = [];
const inProgress = new Set();
const crashes = new Map(); // game id → engine crashes while analysing it

const file = (name) => path.join(dir, name);

async function readJson(f, fallback) {
  try {
    return JSON.parse(await fs.readFile(f, "utf8"));
  } catch {
    return fallback;
  }
}

async function writeJson(f, data, pretty = false) {
  const tmp = f + ".tmp";
  await fs.writeFile(tmp, JSON.stringify(data, null, pretty ? 2 : 0) + "\n", "utf8");
  await fs.rename(tmp, f);
}

function setGames(list) {
  games = list.sort((a, b) => b.end - a.end);
  byId = new Map(games.map((g) => [g.id, g]));
}

export async function initInsights(dataDir) {
  dir = path.join(dataDir, "chesscom");
  await fs.mkdir(dir, { recursive: true });
  // Keep the (large, re-creatable) chess.com data out of the repertoire repo.
  const gi = path.join(dataDir, ".gitignore");
  const cur = await fs.readFile(gi, "utf8").catch(() => "");
  if (!cur.split(/\r?\n/).includes("chesscom/")) await fs.writeFile(gi, cur + (cur && !cur.endsWith("\n") ? "\n" : "") + "chesscom/\n");

  state = await readJson(file("state.json"), {});
  state.settings = { ...DEFAULT_SETTINGS, ...(state.settings || {}) };
  state.archives ||= {};
  setGames((await readJson(file("games.json"), { games: [] })).games || []);
  // Opening names are re-derived on load, so naming fixes apply without a re-import.
  for (const g of games) {
    if (!g.ecoUrl) continue;
    const { name, family } = openingFromUrl(g.ecoUrl);
    g.opening = name;
    g.family = family;
  }
  analysis = await readJson(file("analysis.json"), {});
  if (state.settings.username && state.settings.autoAnalyze && pendingCount() > 0) startAnalysis();
}

const saveState = () => writeJson(file("state.json"), state, true);
const saveGames = () => writeJson(file("games.json"), { games });

let analysisSaveTimer = null;
function scheduleAnalysisSave() {
  if (analysisSaveTimer) return;
  analysisSaveTimer = setTimeout(() => {
    analysisSaveTimer = null;
    writeJson(file("analysis.json"), analysis).catch((e) => console.warn("analysis save failed:", e.message));
  }, 5000);
}

export async function flushInsights() {
  if (!dir) return;
  clearTimeout(analysisSaveTimer);
  analysisSaveTimer = null;
  await writeJson(file("analysis.json"), analysis);
  for (const e of engines) e.quit();
}

// ---------- settings ----------
export async function updateSettings(patch) {
  const s = state.settings;
  const next = { ...s };
  if (typeof patch.username === "string") next.username = patch.username.trim();
  if (patch.nodes != null) next.nodes = Math.max(20000, Math.min(2000000, +patch.nodes || s.nodes));
  if (patch.workers != null) next.workers = Math.max(1, Math.min(os.cpus().length, +patch.workers || s.workers));
  if (patch.sinceMonths != null) next.sinceMonths = Math.max(0, +patch.sinceMonths || 0);
  if (patch.autoAnalyze != null) next.autoAnalyze = !!patch.autoAnalyze;
  if (next.username.toLowerCase() !== s.username.toLowerCase()) {
    // A different account: start over.
    stopAnalysis();
    state.archives = {};
    state.lastSync = null;
    setGames([]);
    analysis = {};
    prepCache.clear();
    await saveGames();
    await writeJson(file("analysis.json"), analysis);
  }
  state.settings = next;
  await saveState();
  return getStatus();
}

// ---------- sync ----------
function monthKey(d) {
  return `${d.getUTCFullYear()}/${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}

export function startSync() {
  if (status.sync.running || !state.settings.username) return getStatus();
  status.sync = { running: true, done: 0, total: 0, added: 0, error: null };
  runSync().catch((e) => {
    status.sync.error = e.message;
  }).finally(() => {
    status.sync.running = false;
  });
  return getStatus();
}

async function runSync() {
  const username = state.settings.username;
  let keys = await listArchives(username);
  if (state.settings.sinceMonths > 0) {
    const from = new Date();
    from.setUTCMonth(from.getUTCMonth() - state.settings.sinceMonths + 1, 1);
    const fromKey = monthKey(from);
    keys = keys.filter((k) => k >= fromKey);
  }
  const current = monthKey(new Date());
  const todo = keys.filter((k) => !state.archives[k]?.complete);
  status.sync.total = todo.length;
  try {
    for (const key of todo) {
      const raw = await fetchArchive(username, key);
      if (state.settings.username !== username) return; // account changed mid-sync
      for (const g of raw) {
        const rec = toRecord(g, username);
        if (rec && !byId.has(rec.id)) {
          games.push(rec);
          byId.set(rec.id, rec);
          status.sync.added++;
        }
      }
      // A month is final once it's over; the current one is re-fetched next time.
      state.archives[key] = { fetchedAt: new Date().toISOString(), complete: key < current };
      status.sync.done++;
    }
    state.lastSync = new Date().toISOString();
  } finally {
    // Keep what was fetched even if a later month failed.
    if (state.settings.username === username) {
      setGames(games);
      await saveGames();
      await saveState();
    }
  }
  if (state.settings.autoAnalyze && pendingCount() > 0) startAnalysis();
}

// ---------- analysis queue ----------
const pending = (g) => !analysis[g.id] && !inProgress.has(g.id) && g.moves;
const pendingCount = () => games.filter((g) => !analysis[g.id] && g.moves).length;

export function startAnalysis() {
  if (status.analysis.running) return getStatus();
  const script = findEngineScript();
  if (!script) {
    status.analysis.error = "Stockfish not found (expected frontend/public/engine/stockfish.js)";
    return getStatus();
  }
  stopRequested = false;
  status.analysis = { running: true, error: null, startedAt: Date.now(), doneSinceStart: 0 };
  const n = state.settings.workers;
  const loops = [];
  for (let k = 0; k < n; k++) loops.push(workerLoop(script));
  Promise.all(loops).finally(() => {
    status.analysis.running = false;
    for (const e of engines) e.quit();
    engines = [];
    clearTimeout(analysisSaveTimer);
    analysisSaveTimer = null;
    writeJson(file("analysis.json"), analysis).catch(() => {});
  });
  return getStatus();
}

export function stopAnalysis() {
  stopRequested = true;
  return getStatus();
}

async function workerLoop(script) {
  let engine = new Engine(script);
  engines.push(engine);
  try {
    await engine.init();
  } catch (e) {
    status.analysis.error = "engine failed to start: " + e.message;
    return;
  }
  while (!stopRequested) {
    const g = games.find(pending); // newest first
    if (!g) break;
    inProgress.add(g.id);
    try {
      const raw = await analyzeGame(engine, g, state.settings.nodes, () => stopRequested);
      if (byId.get(g.id) !== g) continue; // account switched meanwhile
      raw.d = derive(g, raw);
      analysis[g.id] = raw;
      status.analysis.doneSinceStart++;
      scheduleAnalysisSave();
    } catch (e) {
      if (stopRequested) break;
      if (engine.dead) {
        // Engine crashed: retry the game once on a fresh engine, then give up on it.
        const n = (crashes.get(g.id) || 0) + 1;
        crashes.set(g.id, n);
        if (n >= 2) analysis[g.id] = { error: "the engine crashed on this game" };
        engine = new Engine(script);
        engines.push(engine);
        try {
          await engine.init();
        } catch (err) {
          status.analysis.error = "engine failed to restart: " + err.message;
          break;
        }
      } else {
        analysis[g.id] = { error: e.message }; // e.g. unparsable moves — don't retry forever
      }
    } finally {
      inProgress.delete(g.id);
    }
  }
}

// ---------- reads ----------
export function getStatus() {
  const analysed = games.filter((g) => analysis[g.id] && !analysis[g.id].error).length;
  const failed = games.filter((g) => analysis[g.id]?.error).length;
  const a = status.analysis;
  const mins = a.startedAt ? (Date.now() - a.startedAt) / 60000 : 0;
  const rate = a.running && mins > 0.5 && a.doneSinceStart > 0 ? a.doneSinceStart / mins : null;
  const remaining = games.length - analysed - failed;
  return {
    settings: state.settings,
    lastSync: state.lastSync || null,
    games: games.length,
    sync: status.sync,
    analysis: {
      running: a.running,
      stopping: a.running && stopRequested,
      error: a.error,
      analysed,
      failed,
      remaining,
      rate, // games per minute
      etaMin: rate ? Math.round(remaining / rate) : null,
    },
    engineAvailable: !!findEngineScript(),
  };
}

async function loadRep(dataDir, color) {
  const f = path.join(dataDir, `repertoire-${color}.json`);
  try {
    const st = await fs.stat(f);
    return { rep: JSON.parse(await fs.readFile(f, "utf8")), key: `${color}:${st.mtimeMs}` };
  } catch {
    return null;
  }
}

/** Game summaries for the dashboard: record (minus move text) + derived stats + prep walk. */
export async function getSummaries(dataDir) {
  const reps = { white: await loadRep(dataDir, "white"), black: await loadRep(dataDir, "black") };
  const out = [];
  let k = 0;
  for (const g of games) {
    const a = analysis[g.id];
    let d = null;
    if (a && !a.error) {
      if (!a.d || a.d.dv !== DERIVE_VERSION) {
        try {
          a.d = derive(g, a);
          scheduleAnalysisSave();
        } catch {
          a.d = null;
        }
      }
      d = a.d;
    }
    let prep = null;
    const r = reps[g.color];
    if (r) {
      const c = prepCache.get(g.id);
      if (c && c.key === r.key) prep = c.prep;
      else {
        prep = walkPrep(g, r.rep);
        prepCache.set(g.id, { key: r.key, prep });
      }
    }
    const { moves, clk, ...rest } = g;
    out.push({ ...rest, plies: moves ? moves.split(" ").length : 0, d, prep });
    if (++k % 200 === 0) await new Promise((res) => setImmediate(res)); // stay responsive on big histories
  }
  return out;
}

export function getGameDetail(id) {
  const g = byId.get(id);
  if (!g) return null;
  const a = analysis[id];
  const ok = a && !a.error;
  return { ...gameDetail(g, ok ? a : null), d: ok ? a.d : null, error: a?.error || null };
}
