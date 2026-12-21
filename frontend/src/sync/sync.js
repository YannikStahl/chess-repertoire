// Sync between this device and the private GitHub data repo.
//
// Content (repertoire, course) is written on the desktop and read everywhere:
// the desktop pushes its edits, other devices pull. Progress (training, study
// plan) is written everywhere and merged (see merge.js), so studying offline on
// two devices never loses a review.
import { repoClient } from "./github.js";
import { mergeTraining, mergePlan, mergeReminders, hashOf } from "./merge.js";

export const FILES = [
  { path: "repertoire-white.json", kind: "content" },
  { path: "repertoire-black.json", kind: "content" },
  { path: "course-white.json", kind: "content" },
  { path: "course-black.json", kind: "content" },
  { path: "training.json", kind: "progress", merge: mergeTraining },
  { path: "study-plan.json", kind: "progress", merge: mergePlan },
  { path: "reminders.json", kind: "progress", merge: mergeReminders }, // push subscriptions for study reminders
];

const CONFIG_KEY = "sync.config";
const STATE_KEY = "sync.state";
const ls = typeof localStorage !== "undefined" ? localStorage : null;

export function loadConfig() {
  try {
    const c = JSON.parse(ls?.getItem(CONFIG_KEY) || "null");
    return c && c.repo && c.token ? { branch: "main", ...c } : null;
  } catch {
    return null;
  }
}
export function saveConfig(c) {
  if (c) ls?.setItem(CONFIG_KEY, JSON.stringify(c));
  else {
    ls?.removeItem(CONFIG_KEY);
    ls?.removeItem(STATE_KEY);
  }
  emitStatus();
}
function loadState() {
  try {
    return { files: {}, ...JSON.parse(ls?.getItem(STATE_KEY) || "{}") };
  } catch {
    return { files: {} };
  }
}
const saveState = (s) => ls?.setItem(STATE_KEY, JSON.stringify(s));

/**
 * One sync pass. store: { get(path) -> obj|null, put(path, obj) }.
 * canPushContent: this device authors repertoire/course (the desktop).
 * Returns { pulled: [paths], pushed: [paths], conflicts: [paths] }.
 */
export async function syncOnce({ store, config, canPushContent, progressOnly = false, state = loadState(), persist = saveState }) {
  const gh = repoClient(config);
  for (let attempt = 0; ; attempt++) {
    const head = await gh.head();
    const writes = [];
    const pulled = [];
    const conflicts = [];
    const results = {};
    for (const f of FILES) {
      if (progressOnly && f.kind !== "progress") continue;
      const st = state.files[f.path] || {};
      const remoteSha = head.files[f.path] || null;
      const local = await store.get(f.path);
      const localHash = await hashOf(local);
      const remoteUnchanged = !!remoteSha && remoteSha === st.sha;
      let remote = null;
      let remoteHash = null;
      if (remoteSha) {
        if (remoteUnchanged && localHash === st.hash) remoteHash = st.hash; // nothing changed anywhere
        else {
          remote = await gh.readJson(remoteSha);
          remoteHash = await hashOf(remote);
        }
      }
      let result = local;
      let resultHash = localHash;
      if (f.kind === "progress") {
        if (remote || !remoteSha) {
          result = f.merge(local, remote);
          resultHash = await hashOf(result);
        }
      } else if (remoteSha && localHash !== remoteHash) {
        // The authoring device (desktop) also wins on its first sync: its lines are the source.
        const localEdited = local != null && (st.hash == null || localHash !== st.hash);
        if (canPushContent && localEdited) {
          if (!remoteUnchanged && st.sha) conflicts.push(f.path); // both changed: the authoring device wins
        } else {
          result = remote;
          resultHash = remoteHash;
        }
      } else if (!remoteSha && !canPushContent) {
        result = local;
      }
      const push = result != null && resultHash !== remoteHash && (f.kind === "progress" || canPushContent);
      if (resultHash !== localHash && result != null) {
        await store.put(f.path, result);
        pulled.push(f.path);
      }
      if (push) writes.push({ path: f.path, json: result });
      results[f.path] = { remoteSha, hash: push || result == null ? resultHash : remoteHash ?? resultHash };
    }
    try {
      if (writes.length) {
        const kinds = [...new Set(writes.map((w) => (FILES.find((f) => f.path === w.path).kind === "progress" ? "progress" : "lines")))];
        await gh.commitFiles(head, writes, `Sync ${kinds.join(" + ")} from ${config.device || "a device"}`);
      }
    } catch (e) {
      if (e.status === 422 && attempt < 3) continue; // the branch moved under us: redo on the new head
      throw e;
    }
    for (const [path, r] of Object.entries(results)) {
      const w = writes.find((x) => x.path === path);
      state.files[path] = { sha: w ? w.sha : r.remoteSha, hash: r.hash };
    }
    state.last = new Date().toISOString();
    persist(state);
    return { pulled, pushed: writes.map((w) => w.path), conflicts };
  }
}

// ---------- scheduling + status for the UI ----------
let env = null; // { store, canPushContent }
let running = null;
let queued = null;
let timer = null;
let status = { state: "off", last: null, error: null, conflicts: [] };

function emitStatus(patch = {}) {
  const cfg = loadConfig();
  status = { ...status, ...patch, last: loadState().last || null };
  if (!cfg) status.state = "off";
  else if (status.state === "off") status.state = "idle";
  if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent("sync-status", { detail: status }));
}
export const syncStatus = () => status;

export function initSync({ store, canPushContent }) {
  env = { store, canPushContent };
  emitStatus();
  if (typeof window !== "undefined") {
    // Last chance to upload progress when the app goes to the background.
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "hidden" && timer) {
        clearTimeout(timer);
        timer = null;
        syncNow({ progressOnly: true }).catch(() => {});
      }
    });
    window.addEventListener("online", () => syncNow({ progressOnly: true }).catch(() => {}));
  }
}

/** Run a sync now (a full one unless progressOnly). Concurrent calls are chained. */
export function syncNow({ progressOnly = false } = {}) {
  const config = loadConfig();
  if (!config || !env) return Promise.resolve(null);
  if (running) {
    queued = { progressOnly: (queued ? queued.progressOnly : true) && progressOnly };
    return running;
  }
  emitStatus({ state: "syncing", error: null });
  running = syncOnce({ ...env, config, progressOnly })
    .then((r) => {
      emitStatus({ state: "idle", error: null, conflicts: r.conflicts });
      if (r.pulled.length && typeof window !== "undefined") window.dispatchEvent(new CustomEvent("data-synced", { detail: r }));
      return r;
    })
    .catch((e) => {
      emitStatus({ state: typeof navigator !== "undefined" && navigator.onLine === false ? "offline" : "error", error: e.message });
      throw e;
    })
    .finally(() => {
      running = null;
      if (queued) {
        const q = queued;
        queued = null;
        syncNow(q).catch(() => {});
      }
    });
  return running;
}

/** Upload progress a little after the last change (debounced). */
export function requestSync(delay = 15000) {
  if (!loadConfig()) return;
  clearTimeout(timer);
  timer = setTimeout(() => {
    timer = null;
    syncNow({ progressOnly: true }).catch(() => {});
  }, delay);
}

// ---------- phone setup link ----------
export const encodeSetup = (c) => btoa(unescape(encodeURIComponent(JSON.stringify({ repo: c.repo, token: c.token, branch: c.branch || "main" })))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
export function decodeSetup(s) {
  try {
    const c = JSON.parse(decodeURIComponent(escape(atob(s.replace(/-/g, "+").replace(/_/g, "/")))));
    return c.repo && c.token ? c : null;
  } catch {
    return null;
  }
}
