async function json(res) {
  if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
  return res.json();
}

import { localStore } from "./sync/stores.js";
import { requestSync } from "./sync/sync.js";

// The phone build (VITE_STANDALONE=1) has no server: it reads and writes its
// local copy of the synced files, and the sync module talks to GitHub.
export const STANDALONE = import.meta.env?.VITE_STANDALONE === "1";

const afterSave = (r) => {
  requestSync();
  return r;
};

const localApi = {
  getRepertoire: (color) => localStore.get(`repertoire-${color}.json`).then((r) => r || { color, positions: {} }),
  getTraining: () => localStore.get("training.json").then((t) => t || { version: 1, items: {} }),
  saveTraining: (t) => localStore.put("training.json", t).then(() => afterSave({ ok: true })),
  getCourse: (color) => localStore.get(`course-${color}.json`).then((c) => c || { exists: false, packets: [] }),
  getStudyPlan: () => localStore.get("study-plan.json").then((p) => p || { version: 1, settings: null, units: {} }),
  saveStudyPlan: (p) => localStore.put("study-plan.json", p).then(() => afterSave({ ok: true })),
  saveCourse: (color, c) => localStore.put(`course-${color}.json`, c),
  // No server on the phone: Lichess is called directly (both endpoints allow it from a browser).
  explorer: (fen, db = "masters") => lichessExplorer(fen, db),
  cloudEval: (fen, multiPv = 1) =>
    fetch(`https://lichess.org/api/cloud-eval?fen=${encodeURIComponent(fen)}&multiPv=${multiPv}`)
      .then((r) => (r.status === 404 ? { available: false } : r.ok ? r.json().then((d) => ({ available: true, ...d })) : Promise.reject(new Error(r.status)))),
};

// Masters works without a token; the Lichess database (club games) needs a
// free Lichess token (lichess.org/account/oauth/token, no scopes), stored on the device.
export const LICHESS_TOKEN_KEY = "lichess.token";
const explorerCache = new Map();
function lichessExplorer(fen, db) {
  const key = `${db}|${fen}`;
  if (explorerCache.has(key)) return Promise.resolve(explorerCache.get(key));
  const f = encodeURIComponent(fen);
  const url =
    db === "masters"
      ? `https://explorer.lichess.ovh/masters?fen=${f}&moves=12&topGames=0`
      : `https://explorer.lichess.ovh/lichess?fen=${f}&speeds=blitz,rapid&ratings=1600,1800,2000&moves=12&topGames=0&recentGames=0`;
  const token = localStorage.getItem(LICHESS_TOKEN_KEY);
  return fetch(url, { headers: token ? { Authorization: `Bearer ${token}` } : {} })
    .then((r) => (r.ok ? r.json() : { unavailable: true, status: r.status }))
    .catch(() => ({ unavailable: true, status: 0 }))
    .then((d) => {
      if (!d.unavailable) explorerCache.set(key, d);
      return d;
    });
}

const serverApi = {
  getRepertoire: (color) => fetch(`/api/repertoire/${color}`).then(json),
  saveRepertoire: (color, rep) =>
    fetch(`/api/repertoire/${color}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(rep),
    }).then(json),
  getTraining: () => fetch("/api/training").then(json),
  saveTraining: (t) =>
    fetch("/api/training", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(t),
    })
      .then(json)
      .then(afterSave),
  getCourse: (color) => fetch(`/api/course/${color}`).then(json),
  getStudyPlan: () => fetch("/api/study-plan").then(json),
  saveStudyPlan: (p) =>
    fetch("/api/study-plan", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(p),
    })
      .then(json)
      .then(afterSave),
  saveCourse: (color, c) =>
    fetch(`/api/course/${color}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(c),
    }).then(json),
  getWoodpecker: () => fetch("/api/woodpecker").then(json),
  saveWoodpecker: (w) =>
    fetch("/api/woodpecker", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(w),
    }).then(json),
  getGames: () => fetch("/api/games").then(json),
  saveGames: (g) =>
    fetch("/api/games", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(g),
    }).then(json),
  commit: (message) =>
    fetch("/api/git/commit", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message }),
    }).then(json),
  explorer: (fen) => fetch(`/api/explorer?fen=${encodeURIComponent(fen)}`).then(json),
  findGaps: (color, moves, minGames) => fetch(`/api/gaps/${color}?moves=${moves}&minGames=${minGames}`).then(json),
  cloudEval: (fen, multiPv = 1) =>
    fetch(`/api/eval?fen=${encodeURIComponent(fen)}&multiPv=${multiPv}`).then(json),
  chesscomStatus: () => fetch("/api/chesscom/status").then(json),
  chesscomGames: () => fetch("/api/chesscom/games").then(json),
  chesscomGame: (id) => fetch(`/api/chesscom/game/${encodeURIComponent(id)}`).then(json),
  chesscomSettings: (patch) =>
    fetch("/api/chesscom/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    }).then(json),
  chesscomSync: () => fetch("/api/chesscom/sync", { method: "POST" }).then(json),
  chesscomAnalysis: (action) =>
    fetch("/api/chesscom/analysis", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action }),
    }).then(json),
  importPgn: (color, pgn) =>
    fetch(`/api/import/${color}`, {
      method: "POST",
      headers: { "Content-Type": "text/plain" },
      body: pgn,
    }).then(json),
};

export const api = STANDALONE ? localApi : serverApi;
