// Where a device keeps its copy of the synced files.
// Desktop: the local server (data/ folder). Phone: localStorage.
const ROUTES = {
  "repertoire-white.json": "/api/repertoire/white",
  "repertoire-black.json": "/api/repertoire/black",
  "course-white.json": "/api/course/white",
  "course-black.json": "/api/course/black",
  "training.json": "/api/training",
  "study-plan.json": "/api/study-plan",
  "reminders.json": "/api/reminders",
};

export const serverStore = {
  async get(path) {
    const r = await fetch(ROUTES[path], { cache: "no-store" });
    if (!r.ok) throw new Error(`${path}: ${r.status}`);
    const j = await r.json();
    return j && j.exists === false ? null : j;
  },
  async put(path, value) {
    const r = await fetch(ROUTES[path], { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(value) });
    if (!r.ok) throw new Error(`${path}: ${r.status}`);
  },
};

export const localStore = {
  async get(path) {
    const s = localStorage.getItem(`data:${path}`);
    return s ? JSON.parse(s) : null;
  },
  async put(path, value) {
    localStorage.setItem(`data:${path}`, JSON.stringify(value));
  },
};
