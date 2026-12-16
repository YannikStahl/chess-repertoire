// Stockfish for the backend: the same Stockfish 19 lite WASM build the frontend
// ships (frontend/public/engine), run as a child `node` process speaking UCI.
// No native binary needed, so it works identically in dev and in Docker.
import { spawn } from "child_process";
import { existsSync } from "fs";
import path from "path";
import { fileURLToPath } from "url";

const here = path.dirname(fileURLToPath(import.meta.url));

export function findEngineScript() {
  const candidates = [
    process.env.STOCKFISH_JS,
    process.env.PUBLIC_DIR && path.join(process.env.PUBLIC_DIR, "engine", "stockfish.js"),
    path.resolve(here, "../frontend/public/engine/stockfish.js"),
  ].filter(Boolean);
  return candidates.find((p) => existsSync(p)) || null;
}

/**
 * One UCI engine process. `analyse` resolves with the final search result
 * { cp | mate, pv: [uci…], depth } — scores from the side to move's view.
 */
export class Engine {
  constructor(script) {
    this.proc = spawn(process.execPath, [script], { stdio: ["pipe", "pipe", "ignore"] });
    this.buf = "";
    this.listeners = new Set();
    this.dead = false;
    this.proc.stdout.on("data", (d) => {
      this.buf += d;
      let i;
      while ((i = this.buf.indexOf("\n")) >= 0) {
        const line = this.buf.slice(0, i).trim();
        this.buf = this.buf.slice(i + 1);
        for (const fn of [...this.listeners]) fn(line);
      }
    });
    const onDeath = () => {
      this.dead = true;
      for (const fn of [...this.listeners]) fn(null); // wake waiters with "dead"
    };
    this.proc.on("exit", onDeath);
    this.proc.on("error", onDeath);
    this.proc.stdin.on("error", () => {}); // EPIPE after exit is reported via onDeath
  }

  send(cmd) {
    if (!this.dead) this.proc.stdin.write(cmd + "\n");
  }

  // Resolve with the first line matching `pred`; reject if the process dies.
  waitFor(pred, onLine) {
    return new Promise((resolve, reject) => {
      const fn = (line) => {
        if (line === null) {
          this.listeners.delete(fn);
          reject(new Error("engine process exited"));
        } else if (pred(line)) {
          this.listeners.delete(fn);
          resolve(line);
        } else if (onLine) onLine(line);
      };
      this.listeners.add(fn);
    });
  }

  async init() {
    const ok = this.waitFor(
      (l) => l === "uciok",
      (l) => l.startsWith("id name ") && (this.name = l.slice(8))
    );
    this.send("uci");
    await ok;
    this.send("setoption name Hash value 32");
    await this.ready();
  }

  async ready() {
    const r = this.waitFor((l) => l === "readyok");
    this.send("isready");
    await r;
  }

  async newGame() {
    this.send("ucinewgame");
    await this.ready();
  }

  async analyse(fen, nodes) {
    let last = null;
    const done = this.waitFor(
      (l) => l.startsWith("bestmove"),
      (l) => {
        if (l.startsWith("info ") && l.includes(" pv ") && !/ multipv [2-9]/.test(l)) {
          const info = parseInfo(l);
          if (info) last = info;
        }
      }
    );
    this.send(`position fen ${fen}`);
    this.send(`go nodes ${nodes}`);
    const bm = await done;
    if (!last) {
      const best = bm.split(/\s+/)[1];
      return { cp: 0, pv: best && best !== "(none)" ? [best] : [], depth: 0 };
    }
    return last;
  }

  quit() {
    if (this.dead) return;
    this.send("quit");
    setTimeout(() => !this.dead && this.proc.kill(), 1000).unref();
  }
}

function parseInfo(line) {
  const t = line.split(/\s+/);
  const out = {};
  for (let k = 0; k < t.length; k++) {
    const w = t[k];
    if (w === "depth") out.depth = +t[k + 1];
    else if (w === "score") {
      if (t[k + 1] === "cp") out.cp = +t[k + 2];
      else if (t[k + 1] === "mate") out.mate = +t[k + 2];
      // lowerbound / upperbound lines are fine to keep: the last one before
      // bestmove is the completed iteration in practice.
    } else if (w === "pv") {
      out.pv = t.slice(k + 1);
      break;
    }
  }
  if (!out.pv || (out.cp === undefined && out.mate === undefined)) return null;
  return out;
}
