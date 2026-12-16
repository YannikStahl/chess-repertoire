#!/usr/bin/env node
// Build a Woodpecker puzzle set from the free Lichess puzzle database (CC0).
//
// Download once (≈ 1 GB compressed, ~6M puzzles):
//   curl -O https://database.lichess.org/lichess_db_puzzle.csv.zst
//
// Then generate a set (defaults: 100 puzzles, rating 1800 ±100, motifs even):
//   node ingest-puzzles.js --csv lichess_db_puzzle.csv.zst
//
// Options:
//   --csv <path>          path to the .csv or .csv.zst (required)
//   --out <path>          output JSON (default ../data/woodpecker.json)
//   --count <n>           total puzzles (default 100)
//   --rating <n>          target rating centre (default 1800)
//   --band <n>            ± rating window (default 100)
//   --min-popularity <n>  popularity floor, -100..100 (default 80)
//   --themes a,b,c        motif themes to balance across (default below)
//   --openings sub,sub    only puzzles whose OpeningTags contain one of these
//   --force               overwrite an existing set (discards training progress)

import { createReadStream, existsSync } from "fs";
import { writeFile } from "fs/promises";
import { createInterface } from "readline";
import zlib from "zlib";
import path from "path";
import { fileURLToPath } from "url";

const HERE = path.dirname(fileURLToPath(import.meta.url));

// Lichess tactical-motif theme tags — the standard vocabulary, evenly sampled.
const DEFAULT_THEMES = [
  "fork", "pin", "skewer", "discoveredAttack", "doubleCheck", "deflection",
  "attraction", "interference", "clearance", "xRayAttack", "zwischenzug",
  "hangingPiece", "backRankMate", "smotheredMate",
];

function arg(name, fallback) {
  const i = process.argv.indexOf(`--${name}`);
  if (i === -1) return fallback;
  const v = process.argv[i + 1];
  return v && !v.startsWith("--") ? v : true;
}

const csvPath = arg("csv");
if (!csvPath || csvPath === true) {
  console.error("error: --csv <path to lichess_db_puzzle.csv[.zst]> is required");
  process.exit(1);
}
const outPath = path.resolve(HERE, arg("out", "../data/woodpecker.json"));
const count = parseInt(arg("count", "100"), 10);
const center = parseInt(arg("rating", "1800"), 10);
const band = parseInt(arg("band", "100"), 10);
const minPop = parseInt(arg("min-popularity", "80"), 10);
const themes = String(arg("themes", DEFAULT_THEMES.join(","))).split(",").map((t) => t.trim()).filter(Boolean);
const openings = arg("openings") && arg("openings") !== true ? String(arg("openings")).split(",").map((s) => s.trim().toLowerCase()) : null;
const force = arg("force") === true;

if (existsSync(outPath) && !force) {
  console.error(`error: ${outPath} already exists. Re-run with --force to replace it (this discards training progress).`);
  process.exit(1);
}

const ratingMin = center - band;
const ratingMax = center + band;
const cap = Math.ceil(count / themes.length);
const buckets = new Map(themes.map((t) => [t, []]));
const seen = new Map(themes.map((t) => [t, 0]));
let rows = 0;
let matchedRows = 0;

let input = createReadStream(csvPath);
if (csvPath.endsWith(".zst")) {
  if (typeof zlib.createZstdDecompress !== "function") {
    console.error("error: this Node lacks zstd support — decompress first: `zstd -d lichess_db_puzzle.csv.zst`");
    process.exit(1);
  }
  input = input.pipe(zlib.createZstdDecompress());
}

const rl = createInterface({ input, crlfDelay: Infinity });
let headerSeen = false;

console.log(`Scanning ${csvPath} for ${count} puzzles, rating ${ratingMin}-${ratingMax}, ${themes.length} motifs…`);

rl.on("line", (line) => {
  if (!headerSeen) {
    headerSeen = true;
    if (line.startsWith("PuzzleId")) return; // skip header row
  }
  // PuzzleId,FEN,Moves,Rating,RatingDeviation,Popularity,NbPlays,Themes,GameUrl,OpeningTags
  const f = line.split(",");
  if (f.length < 8) return;
  rows++;
  const rating = +f[3];
  if (!(rating >= ratingMin && rating <= ratingMax)) return;
  if (+f[5] < minPop) return;
  if (openings) {
    const tags = (f[9] || "").toLowerCase();
    if (!openings.some((o) => tags.includes(o))) return;
  }
  const rowThemes = f[7].split(" ");
  const matched = themes.filter((t) => rowThemes.includes(t));
  if (matched.length === 0) return;
  matchedRows++;

  // Assign to the matched motif whose bucket is currently smallest (balances),
  // then reservoir-sample within that bucket so the choice across the file is
  // uniform rather than "first N".
  matched.sort((a, b) => buckets.get(a).length - buckets.get(b).length || seen.get(a) - seen.get(b));
  const t = matched[0];
  seen.set(t, seen.get(t) + 1);
  const arr = buckets.get(t);
  const puzzle = {
    id: f[0],
    fen: f[1],
    moves: f[2].split(" "),
    rating,
    theme: t,
    themes: rowThemes.filter((x) => themes.includes(x)),
    url: f[8] || "",
  };
  if (arr.length < cap) arr.push(puzzle);
  else {
    const j = Math.floor(Math.random() * seen.get(t));
    if (j < cap) arr[j] = puzzle;
  }
});

rl.on("close", async () => {
  // Round-robin across motifs to reach `count`, keeping the spread even.
  const chosen = [];
  let added = true;
  while (chosen.length < count && added) {
    added = false;
    for (const t of themes) {
      const arr = buckets.get(t);
      if (arr.length) {
        chosen.push(arr.pop());
        added = true;
        if (chosen.length >= count) break;
      }
    }
  }
  // Shuffle the final set so motifs aren't grouped.
  for (let i = chosen.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [chosen[i], chosen[j]] = [chosen[j], chosen[i]];
  }

  const byTheme = {};
  for (const p of chosen) byTheme[p.theme] = (byTheme[p.theme] || 0) + 1;

  const out = {
    version: 1,
    createdAt: new Date().toISOString(),
    params: { count, rating: center, band, minPopularity: minPop, themes, openings },
    puzzles: chosen,
    cycles: [],
  };
  await writeFile(outPath, JSON.stringify(out, null, 2) + "\n", "utf8");

  console.log(`\nScanned ${rows.toLocaleString()} puzzles, ${matchedRows.toLocaleString()} in range.`);
  console.log(`Selected ${chosen.length}:`);
  for (const t of themes) console.log(`  ${t.padEnd(18)} ${byTheme[t] || 0}`);
  if (chosen.length < count) console.log(`(only ${chosen.length} found — widen --band or lower --min-popularity for more)`);
  console.log(`\nWrote ${outPath}`);
});
