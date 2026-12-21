// Go deeper in the main lines of every opening, and mark them as main lines.
//
//   node tools/deepen-main-lines.mjs plan    # pick the lines, extend them, write tools/.cache/deepen-plan.json
//   node tools/deepen-main-lines.mjs forced  # instead: extend every line whose last reply is (nearly) forced
//   node tools/deepen-main-lines.mjs apply   # write the plan into the repertoire + course (through the app at :3001)
//
// forced: a line should end where the opponent has a real choice. When one reply
// is played in FORCED% (90) or more of the club games reaching the line's final
// position, that reply and your answer join the line — repeated until the
// opponent has a choice (at most FORCED_MAX of your moves). Main lines stay main.
//
// Openings = the repertoire's labels (Advance French, Alapin: 2...d5, London, …).
// Main lines = the 2 lines per opening (3 when it has 8+ lines) whose final
// position the most club games reach (Lichess 1600–2000, bullet + blitz),
// one per final position.
// Each main line is extended by up to EXTRA moves of yours along the main path:
//   their move — the reply club players choose most often;
//   your move  — the most popular move of strong players (Lichess 2200+,
//                blitz/rapid/classical) when Stockfish rates it within 40cp of its
//                own best, otherwise Stockfish's move. A move the repertoire
//                already plays in that position (transposition) is kept.
// The new line end gets the usual note (their best try, the usual reply, your
// next move, Stockfish's verdict) with arrows.
//
// Needs LICHESS_TOKEN (set -a; . ./.env) and the app running on localhost:3001.
import { readFileSync, writeFileSync, existsSync, mkdirSync, renameSync } from "fs";
import { fileURLToPath } from "url";
import path from "path";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const { Chess } = await import(`${ROOT}/frontend/node_modules/chess.js/dist/esm/chess.js`);
const { categoryMembership, toEpd } = await import(`${ROOT}/frontend/src/chess-utils.js`);
const { planCourseUpdate, describeUpdate } = await import(`${ROOT}/frontend/src/components/course/courseUpdate.js`);
const { Engine, findEngineScript } = await import(`${ROOT}/backend/engine-pool.js`);

const API = process.env.API || "http://localhost:3001";
const EXTRA = +(process.env.EXTRA || 3); // own moves to add
const MIN_GAMES = 40; // stop where fewer club games reach the position
const MAX_LOSS = 40; // cp a strong players' move may lose against Stockfish's best
const FORCED = +(process.env.FORCED || 90); // % of club games: a reply this common belongs to the line
const FORCED_MAX = 4; // own moves added at most per line in "forced" mode
const FORCED_MIN_GAMES = 10; // fewer club games than this: not enough to call a reply forced
const CACHE_DIR = `${ROOT}/tools/.cache`;
const PLAN = `${CACHE_DIR}/deepen-plan.json`;
mkdirSync(CACHE_DIR, { recursive: true });

// ---------- caches ----------
function loadCache(name) {
  const f = `${CACHE_DIR}/${name}.json`;
  return existsSync(f) ? JSON.parse(readFileSync(f, "utf8")) : {};
}
function saveCache(name, obj) {
  const f = `${CACHE_DIR}/${name}.json`;
  writeFileSync(f + ".tmp", JSON.stringify(obj));
  renameSync(f + ".tmp", f);
}
const exCache = loadCache("explorer");
const evCache = loadCache("engine");

// ---------- Lichess explorer ----------
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let lastReq = 0;
async function explore(fen, db) {
  const key = `${db}|${fen}`;
  if (key in exCache) return exCache[key];
  const f = encodeURIComponent(fen);
  const url =
    db === "club"
      ? `https://explorer.lichess.ovh/lichess?fen=${f}&speeds=bullet,blitz&ratings=1600,1800,2000&moves=12&topGames=0&recentGames=0`
      : `https://explorer.lichess.ovh/lichess?fen=${f}&speeds=blitz,rapid,classical&ratings=2200,2500&moves=8&topGames=0&recentGames=0`;
  for (;;) {
    const wait = lastReq + 400 - Date.now();
    if (wait > 0) await sleep(wait);
    lastReq = Date.now();
    const r = await fetch(url, { headers: { Authorization: `Bearer ${process.env.LICHESS_TOKEN}` } });
    if (r.status === 429) {
      console.error("  explorer rate limit — waiting a minute");
      await sleep(61000);
      continue;
    }
    if (!r.ok) throw new Error(`explorer ${r.status}`);
    const d = await r.json();
    const out = { total: d.white + d.draws + d.black, moves: d.moves.map((m) => ({ san: m.san, n: m.white + m.draws + m.black })) };
    exCache[key] = out;
    if (Object.keys(exCache).length % 20 === 0) saveCache("explorer", exCache);
    return out;
  }
}

// ---------- Stockfish ----------
const engines = [];
const idle = [];
const waiters = [];
async function getEngine() {
  if (idle.length) return idle.pop();
  if (engines.length < 3) {
    const e = new Engine(findEngineScript());
    engines.push(e);
    await e.init();
    return e;
  }
  return new Promise((r) => waiters.push(r));
}
const release = (e) => (waiters.length ? waiters.shift()(e) : idle.push(e));
// { cp: White's view (mate = ±10000), pv: [uci…] }
async function analyse(fen, nodes = 1000000) {
  const key = `${toEpd(fen)}|${nodes}`;
  if (evCache[key]) return evCache[key];
  const c = new Chess(fen);
  let out;
  if (c.isCheckmate()) out = { cp: c.turn() === "w" ? -10000 : 10000, pv: [] };
  else if (c.isDraw()) out = { cp: 0, pv: [] };
  else {
    const e = await getEngine();
    try {
      const r = await e.analyse(fen, nodes);
      const s = c.turn() === "w" ? 1 : -1;
      out = { cp: r.mate != null ? s * Math.sign(r.mate) * 10000 : s * r.cp, pv: (r.pv || []).slice(0, 8) };
    } finally {
      release(e);
    }
  }
  evCache[key] = out;
  if (Object.keys(evCache).length % 20 === 0) saveCache("engine", evCache);
  return out;
}

// ---------- chess helpers ----------
const fenOf = (sans) => {
  const c = new Chess();
  for (const s of sans) c.move(s);
  return c.fen();
};
const uciSan = (fen, uci) => {
  try {
    return new Chess(fen).move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] }).san;
  } catch {
    return null;
  }
};
const label = (sans, i) => `${Math.floor(i / 2) + 1}${i % 2 ? "…" : "."}${sans[i]}`;
const mineAt = (color, ply) => (color === "white" ? ply % 2 === 0 : ply % 2 === 1);

async function chooseMine(fen, color) {
  const sign = color === "white" ? 1 : -1;
  const best = await analyse(fen);
  const bestSan = best.pv[0] && uciSan(fen, best.pv[0]);
  const strong = await explore(fen, "strong");
  for (const m of (strong?.moves || []).filter((x) => x.n >= 10).slice(0, 4)) {
    if (m.san === bestSan) return { san: m.san, why: "strong players + Stockfish" };
    const c = new Chess(fen);
    try {
      c.move(m.san);
    } catch {
      continue;
    }
    const after = await analyse(c.fen(), 600000);
    if (sign * (best.cp - after.cp) <= MAX_LOSS) return { san: m.san, why: "strong players" };
  }
  return bestSan ? { san: bestSan, why: "Stockfish" } : null;
}

async function endNote(sans, color) {
  const n = sans.length;
  const fen = fenOf(sans);
  const ex = await explore(fen, "club");
  const reply = ex?.moves[0];
  const arrows = [];
  const them = await analyse(fen);
  const tryUci = them.pv[0];
  const trySan = tryUci && uciSan(fen, tryUci);
  let text = "";
  if (trySan && reply && trySan !== reply.san) {
    text += `Their most dangerous try: ${label([...sans, trySan], n)}. `;
    arrows.push({ orig: tryUci.slice(0, 2), dest: tryUci.slice(2, 4), brush: "red" });
  }
  if (!reply) return { text: text + "Stockfish: about equal.", arrows };
  const c = new Chess(fen);
  const r = c.move(reply.san);
  arrows.push({ orig: r.from, dest: r.to, brush: "rep" });
  const f2 = c.fen();
  const a = await analyse(f2);
  const plan = a.pv.slice(0, 3).map((u, i, all) => {
    const cc = new Chess(f2);
    for (const x of all.slice(0, i)) cc.move({ from: x.slice(0, 2), to: x.slice(2, 4), promotion: x[4] });
    return cc.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
  });
  const sign = color === "white" ? 1 : -1;
  const ev = sign * a.cp;
  const verdict = Math.abs(ev) >= 9000 ? (ev > 0 ? "winning" : "losing") : ev >= 80 ? "you're better" : ev <= -80 ? "you're slightly worse — keep it solid" : "about equal";
  text += `Expect ${label([...sans, reply.san], n)} (${Math.round((reply.n / ex.total) * 100)}% of club games). `;
  if (plan[0]) {
    text += `Your plan: ${label([...sans, reply.san, plan[0].san], n + 1)}${plan[2] ? `, then ${plan[2].san}` : ""}. `;
    arrows.push({ orig: plan[0].from, dest: plan[0].to, brush: "green" });
  }
  text += `Stockfish: ${verdict}.`;
  return { text, arrows };
}

// ---------- plan ----------
async function planColor(color) {
  const rep = await (await fetch(`${API}/api/repertoire/${color}`)).json();
  const course = await (await fetch(`${API}/api/course/${color}`)).json();
  const mem = categoryMembership(rep);
  const groups = new Map();
  for (const p of course.packets)
    for (const l of p.lines) {
      const end = toEpd(fenOf(l.sans));
      const labels = [...mem.keys()].filter((c) => mem.get(c).has(end)).sort((a, b) => mem.get(a).size - mem.get(b).size);
      const g = labels[0] || "(other)";
      if (!groups.has(g)) groups.set(g, []);
      groups.get(g).push({ sans: l.sans, end, packet: p.id, main: !!l.main });
    }
  // Lines already marked main stay as they are; a re-run only fills gaps.
  const chosen = [];
  // Final positions of all main lines (deepened move orders of them included).
  const mainEnds = () => new Set([...groups.values()].flat().filter((l) => l.main).map((l) => l.end).concat(chosen.map((c) => c.end)));
  const take = (ls, k, opening) => {
    let count = ls.filter((l) => l.main).length + chosen.filter((c) => ls.includes(c.src)).length;
    const taken = mainEnds();
    for (const l of ls.filter((x) => !x.main).sort((a, b) => b.games - a.games)) {
      if (count >= k) break;
      if (taken.has(l.end)) continue;
      taken.add(l.end);
      chosen.push({ ...l, opening, src: l });
      count++;
    }
  };
  for (const [g, ls] of groups) {
    for (const l of ls) l.games = (await explore(fenOf(l.sans), "club"))?.total || 0;
    take(ls, ls.length >= 8 ? 3 : 2, g);
  }
  // Every packet gets main lines of its own (an opening label can span packets).
  for (const p of course.packets) {
    const ls = [...groups.values()].flat().filter((l) => l.packet === p.id);
    const want = ls.length >= 15 ? 3 : 2;
    const have = ls.filter((l) => l.main).length + chosen.filter((c) => c.packet === p.id).length;
    if (have < want) take(ls.filter((l) => !chosen.some((c) => c.src === l)), want - have + ls.filter((l) => l.main).length, `${p.title} (packet)`);
  }
  const out = [];
  for (const l of chosen) {
    const sans = [...l.sans];
    const how = [];
    for (let k = 0; k < EXTRA; k++) {
      const fen = fenOf(sans);
      if (new Chess(fen).isGameOver()) break;
      const ex = await explore(fen, "club");
      const opp = ex?.moves[0];
      if (!ex || ex.total < MIN_GAMES || !opp || opp.n < 20) break;
      const c = new Chess(fen);
      c.move(opp.san);
      if (c.isGameOver()) break;
      // A move the repertoire already plays here (a transposition) wins.
      const stored = (rep.positions[toEpd(c.fen())]?.moves || []).find((m) => m.mine);
      const mine = stored ? { san: stored.san, why: "already in your repertoire" } : await chooseMine(c.fen(), color);
      if (!mine) break;
      sans.push(opp.san, mine.san);
      how.push(`${label(sans, sans.length - 2)} (${Math.round((opp.n / ex.total) * 100)}%) ${label(sans, sans.length - 1)} [${mine.why}]`);
    }
    const end = sans.length > l.sans.length ? await endNote(sans, color) : null;
    out.push({ opening: l.opening, packet: l.packet, games: l.games, from: l.sans, sans, how, end });
    console.error(`  ${color} ${l.opening}: ${l.sans.join(" ")} → +${(sans.length - l.sans.length) / 2} moves`);
    saveCache("explorer", exCache);
    saveCache("engine", evCache);
  }
  return out;
}

// ---------- forced replies ----------
async function planForced(color) {
  const rep = await (await fetch(`${API}/api/repertoire/${color}`)).json();
  const course = await (await fetch(`${API}/api/course/${color}`)).json();
  const out = [];
  for (const p of course.packets)
    for (const l of p.lines) {
      const sans = [...l.sans];
      const how = [];
      for (let k = 0; k < FORCED_MAX; k++) {
        if (mineAt(color, sans.length)) break; // the line ends with you to move: nothing to complete
        const fen = fenOf(sans);
        if (new Chess(fen).isGameOver()) break;
        const ex = await explore(fen, "club");
        const opp = ex?.moves[0];
        if (!ex || ex.total < FORCED_MIN_GAMES || !opp) break;
        const share = (opp.n / ex.total) * 100;
        if (share < FORCED) break;
        const c = new Chess(fen);
        c.move(opp.san);
        if (c.isGameOver()) break;
        const stored = (rep.positions[toEpd(c.fen())]?.moves || []).find((m) => m.mine);
        const mine = stored ? { san: stored.san, why: "already in your repertoire" } : await chooseMine(c.fen(), color);
        if (!mine) break;
        sans.push(opp.san, mine.san);
        how.push(`${label(sans, sans.length - 2)} (${Math.round(share)}% of ${ex.total}) ${label(sans, sans.length - 1)} [${mine.why}]`);
      }
      if (sans.length === l.sans.length) continue;
      const end = await endNote(sans, color);
      out.push({ opening: p.title, packet: p.id, from: l.sans, sans, how, end, main: !!l.main });
      console.error(`  ${color} ${p.id}: ${l.sans.slice(-2).join(" ")} … +${how.join(" + ")} → ${end.text.match(/Expect [^)]*\)/)?.[0] || ""}`);
      saveCache("explorer", exCache);
      saveCache("engine", evCache);
    }
  return out;
}

// ---------- apply ----------
function addPath(rep, sans, color, markMain) {
  const c = new Chess();
  sans.forEach((s, i) => {
    const from = toEpd(c.fen());
    const m = c.move(s);
    const to = toEpd(c.fen());
    rep.positions[from] ||= { annotation: "", moves: [] };
    rep.positions[to] ||= { annotation: "", moves: [] };
    let e = rep.positions[from].moves.find((x) => x.san === m.san);
    if (!e) {
      e = { san: m.san, uci: m.from + m.to + (m.promotion || ""), target: to, mine: mineAt(color, i) };
      rep.positions[from].moves.push(e);
    }
    if (markMain) e.main = true;
  });
  return toEpd(c.fen());
}

async function apply(plan) {
  for (const color of ["white", "black"]) {
    const items = plan[color];
    const rep = await (await fetch(`${API}/api/repertoire/${color}`)).json();
    const course = await (await fetch(`${API}/api/course/${color}`)).json();
    const extended = new Map(); // old line → item
    for (const it of items) {
      const leaf = addPath(rep, it.sans, color, it.main !== false);
      if (it.end) {
        rep.positions[leaf].annotation = it.end.text;
        rep.positions[leaf].arrows = it.end.arrows.filter((a) => a.brush !== "rep");
      }
      extended.set(it.from.join(" "), it);
    }
    for (const p of course.packets)
      p.lines = p.lines.map((l) => {
        const it = extended.get(l.sans.join(" "));
        return it ? { ...l, sans: it.sans, end: it.end || l.end, main: it.main !== false || !!l.main } : l;
      });
    // Other move orders of a deepened line follow it (same final position, same note).
    const check = planCourseUpdate(course, rep, color);
    const byEnd = new Map(items.map((it) => [toEpd(fenOf(it.sans)), it]));
    for (const p of check.course.packets)
      for (const l of p.lines)
        if (l.edited) {
          const it = byEnd.get(toEpd(fenOf(l.sans)));
          if (it) {
            l.end = it.end;
            delete l.edited;
          }
        }
    const again = planCourseUpdate(check.course, rep, color);
    console.log(`${color}: ${items.filter((x) => x.end).length} lines extended, ${check.summary.extended.length} other move orders followed | consistency: ${again.changed ? describeUpdate(again.summary) : "course matches repertoire"}`);
    if (process.env.DRY) continue;
    for (const [url, body] of [[`/api/repertoire/${color}`, rep], [`/api/course/${color}`, check.course]]) {
      const r = await fetch(API + url, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      if (!r.ok) throw new Error(`${url} ${r.status}`);
    }
  }
}

const mode = process.argv[2] || "plan";
if (mode === "plan") {
  if (!process.env.LICHESS_TOKEN) throw new Error("LICHESS_TOKEN missing (set -a; . ./.env)");
  const plan = { white: await planColor("white"), black: await planColor("black") };
  writeFileSync(PLAN, JSON.stringify(plan, null, 1));
  saveCache("explorer", exCache);
  saveCache("engine", evCache);
  console.log(`plan written to ${PLAN}`);
} else if (mode === "forced") {
  if (!process.env.LICHESS_TOKEN) throw new Error("LICHESS_TOKEN missing (set -a; . ./.env)");
  const plan = { white: await planForced("white"), black: await planForced("black") };
  writeFileSync(PLAN, JSON.stringify(plan, null, 1));
  saveCache("explorer", exCache);
  saveCache("engine", evCache);
  console.log(`plan written to ${PLAN}: ${plan.white.length} white and ${plan.black.length} black lines extended`);
} else if (mode === "apply") {
  await apply(JSON.parse(readFileSync(PLAN, "utf8")));
}
for (const e of engines) e.quit();
process.exit(0);
