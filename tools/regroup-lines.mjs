#!/usr/bin/env node
// Put every course line in the packet it starts in (packetHome in
// frontend/src/components/course/sections.js): a transposition stays with the
// opening it started as — 1.e4 c5 2.c3 e6 is an Alapin line, 1.c4 an English.
// A moved line keeps its notes and lands next to the line it shares the most
// moves with; the tactics / punish puzzles that branch from it move with it.
// Line progress is keyed by the moves, so it stays as it is.
//
//   node tools/regroup-lines.mjs                  # dry run: what would move
//   node tools/regroup-lines.mjs --apply          # rewrite data/course-*.json
//   DATA_DIR=/path/to/data node tools/regroup-lines.mjs --apply
import { readFileSync, writeFileSync } from "fs";
import { fileURLToPath } from "url";
import path from "path";
import { packetHome } from "../frontend/src/components/course/sections.js";
import { closestLine } from "../frontend/src/components/course/traps.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DIR = process.env.DATA_DIR || path.join(ROOT, "data");
const APPLY = process.argv.includes("--apply");
const show = (sans) => sans.slice(0, 10).join(" ") + (sans.length > 10 ? " …" : "");

function regroup(course, color) {
  const ids = course.packets.map((p) => p.id);
  const byId = new Map(course.packets.map((p) => [p.id, p]));
  const moves = []; // { line, from, to }
  for (const p of course.packets)
    for (const l of p.lines) {
      const home = packetHome(color, l.sans, ids);
      if (home && home !== p.id) moves.push({ line: l, from: p.id, to: home });
    }
  if (!moves.length) return { moves, puzzles: [] };
  const moving = new Map(moves.map((m) => [m.line, m]));

  // Puzzles follow the line they branch from (as the sections place them).
  const puzzles = [];
  for (const p of course.packets)
    for (const key of ["tactics", "punish"])
      for (const g of p[key] || []) {
        g.examples = g.examples.filter((ex) => {
          const m = moving.get(p.lines[closestLine(p.lines, ex.line)]);
          if (!m) return true;
          puzzles.push({ key, group: g, ex, from: p.id, to: m.to });
          return false;
        });
      }

  for (const p of course.packets) p.lines = p.lines.filter((l) => !moving.has(l));
  for (const m of moves) {
    const t = byId.get(m.to);
    t.lines.splice(t.lines.length ? closestLine(t.lines, m.line.sans) + 1 : 0, 0, m.line);
  }
  for (const z of puzzles) {
    const t = byId.get(z.to);
    t[z.key] ||= [];
    let g = t[z.key].find((x) => x.title === z.group.title);
    if (!g) t[z.key].push((g = { ...z.group, examples: [] }));
    g.examples.push(z.ex);
  }
  for (const p of course.packets) for (const key of ["tactics", "punish"]) if (p[key]) p[key] = p[key].filter((g) => g.examples.length);
  return { moves, puzzles };
}

let total = 0;
for (const color of ["white", "black"]) {
  const file = path.join(DIR, `course-${color}.json`);
  const course = JSON.parse(readFileSync(file, "utf8"));
  const { moves, puzzles } = regroup(course, color);
  total += moves.length;
  console.log(`${color}: ${moves.length} line(s), ${puzzles.length} puzzle(s) to move`);
  for (const m of moves) console.log(`  ${m.from} → ${m.to}: ${show(m.line.sans)}`);
  for (const z of puzzles) console.log(`  ${z.key} "${z.group.title}" ${z.from} → ${z.to}: ${show(z.ex.line)}`);
  if (APPLY && moves.length) {
    course.updated = new Date().toISOString();
    writeFileSync(file, JSON.stringify(course, null, 2) + "\n");
    console.log(`  wrote ${file}`);
  }
}
if (!APPLY && total) console.log("\ndry run — add --apply to write the course files");
