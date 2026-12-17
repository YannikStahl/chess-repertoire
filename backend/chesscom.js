// chess.com public API client (https://www.chess.com/news/view/published-data-api).
// No auth; games come in monthly archives. Requests are made one at a time —
// the API rate-limits parallel requests.

import { netError } from "./net-error.js";

const UA = "chess-repertoire (personal analysis tool)";
const STANDARD_START = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";
const DRAW_CODES = new Set(["agreed", "repetition", "stalemate", "insufficient", "50move", "timevsinsufficient"]);

async function getJson(url) {
  let r;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      r = await fetch(url, { headers: { "User-Agent": UA }, signal: AbortSignal.timeout(30000) });
    } catch (e) {
      throw netError(e, "chess.com");
    }
    if (r.status !== 429) break;
    await new Promise((res) => setTimeout(res, 2000 * (attempt + 1)));
  }
  if (r.status === 404) {
    const e = new Error("not found");
    e.status = 404;
    throw e;
  }
  if (!r.ok) throw new Error(`chess.com ${r.status}`);
  return r.json();
}

// ["2024/01", …] oldest first.
export async function listArchives(username) {
  try {
    const d = await getJson(`https://api.chess.com/pub/player/${encodeURIComponent(username.toLowerCase())}/games/archives`);
    return (d.archives || []).map((u) => u.split("/games/")[1]).filter(Boolean);
  } catch (e) {
    if (e.status === 404) throw new Error(`chess.com user "${username}" not found`);
    throw e;
  }
}

export async function fetchArchive(username, key) {
  const d = await getJson(`https://api.chess.com/pub/player/${encodeURIComponent(username.toLowerCase())}/games/${key}`);
  return d.games || [];
}

// Movetext → { sans: [...], clocks: [deciseconds remaining after each ply | null] }.
export function parseMovetext(pgn) {
  const body = pgn.replace(/^\[.*\]\s*$/gm, "");
  const sans = [];
  const clocks = [];
  const re = /\{([^}]*)\}|(\d+\.(?:\.\.)?)|(\$\d+)|(1-0|0-1|1\/2-1\/2|\*)|([^\s{}()]+)/g;
  let m;
  while ((m = re.exec(body))) {
    if (m[1] !== undefined) {
      const c = /\[%clk\s+(\d+):(\d+):(\d+(?:\.\d+)?)\]/.exec(m[1]);
      if (c && sans.length) clocks[sans.length - 1] = Math.round((+c[1] * 3600 + +c[2] * 60 + +c[3]) * 10);
    } else if (m[5] !== undefined) {
      sans.push(m[5].replace(/[!?]+$/, ""));
    }
  }
  for (let i = 0; i < sans.length; i++) if (clocks[i] === undefined) clocks[i] = null;
  return { sans, clocks };
}

// "180+2" → { base: 180, inc: 2 }; daily "1/86400" → { base: null, inc: 0 }.
export function parseTimeControl(tc) {
  if (!tc || tc.includes("/")) return { base: null, inc: 0 };
  const [b, i] = tc.split("+");
  return { base: +b || null, inc: +i || 0 };
}

// "https://www.chess.com/openings/Kings-Indian-Defense-Normal-Variation-4.e4-d6"
//   → { name: "King's Indian Defense: Normal Variation", family: "King's Indian Defense" }
const FAMILY_END = new Set(["Defense", "Opening", "Game", "Gambit", "Attack", "System", "Countergambit"]);
const APOSTROPHES = { Kings: "King's", Queens: "Queen's", Bishops: "Bishop's", Alekhines: "Alekhine's", Petrovs: "Petrov's", Owens: "Owen's", Birds: "Bird's", Larsens: "Larsen's" };
export function openingFromUrl(url) {
  if (!url) return { name: "Unknown", family: "Unknown" };
  const slug = decodeURIComponent(url.split("/openings/")[1] || "").split("?")[0];
  const words = [];
  for (const w of slug.split("-")) {
    if (/^\d/.test(w) || /\.\.\./.test(w)) break; // move list starts ("4.e4", "3...Nf6")
    words.push(APOSTROPHES[w] || w);
  }
  // "Modern-Defense-with-1-d4": drop connectors left dangling before the moves.
  while (words.length && /^(with|and|or|the|of|in|on|vs)$/i.test(words[words.length - 1])) words.pop();
  if (!words.length) return { name: "Unknown", family: "Unknown" };
  let cut = words.findIndex((w) => FAMILY_END.has(w));
  if (cut < 0) cut = Math.min(words.length, 2) - 1;
  const family = words.slice(0, cut + 1).join(" ");
  const rest = words.slice(cut + 1).join(" ");
  return { family, name: rest ? `${family}: ${rest}` : family };
}

/**
 * chess.com game JSON → compact stored record, from `username`'s side.
 * Returns null for games we don't analyse (variants, custom start positions).
 */
export function toRecord(g, username) {
  if (g.rules !== "chess" || !g.pgn) return null;
  if (g.initial_setup && g.initial_setup !== STANDARD_START) return null;
  const me = username.toLowerCase();
  const color = g.white?.username?.toLowerCase() === me ? "white" : g.black?.username?.toLowerCase() === me ? "black" : null;
  if (!color) return null;
  const opp = color === "white" ? "black" : "white";
  const myRes = g[color].result;
  const result = myRes === "win" ? "win" : DRAW_CODES.has(myRes) ? "draw" : "loss";
  const how = result === "win" ? g[opp].result : myRes;
  const { sans, clocks } = parseMovetext(g.pgn);
  const { base, inc } = parseTimeControl(g.time_control);
  const ecoUrl = /\[ECOUrl "([^"]*)"\]/.exec(g.pgn)?.[1] || g.eco || "";
  const eco = /\[ECO "([^"]*)"\]/.exec(g.pgn)?.[1] || "";
  const { name, family } = openingFromUrl(ecoUrl);
  const id = g.uuid || g.url;
  return {
    id,
    url: g.url,
    end: g.end_time,
    tc: g.time_control,
    tclass: g.time_class,
    rated: !!g.rated,
    base,
    inc,
    color,
    myRating: g[color].rating,
    oppRating: g[opp].rating,
    opp: g[opp].username,
    result,
    how,
    eco,
    ecoUrl,
    opening: name,
    family,
    ...(g.accuracies ? { ccAcc: { me: g.accuracies[color], opp: g.accuracies[opp] } } : {}),
    moves: sans.join(" "),
    clk: clocks,
  };
}
