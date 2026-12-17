// Middlegame plans from the pawn structure.
//
// Reads a position and explains, for one side, what the structure asks for:
// which weaknesses to pressure, which pieces to trade or keep, which pawn
// breaks the chains point to, where the knights belong (with a route), what
// the kings' placement means. The same analysis from the opponent's side gives
// "what they want". Everything is derived from the position itself (no engine),
// so it works for any line, including ones added in the editor.
import { Chess } from "chess.js";

const FILES = "abcdefgh";
const sq = (f, r) => FILES[f] + (r + 1);
const isLight = (f, r) => (f + r) % 2 === 1;
const other = (c) => (c === "w" ? "b" : "w");
const fwd = (c) => (c === "w" ? 1 : -1);
const rel = (c, r) => (c === "w" ? r : 7 - r); // 0 = own back rank
const inside = (f, r) => f >= 0 && f < 8 && r >= 0 && r < 8;
const CENTRE = new Set([2, 3, 4, 5]); // c–f
const L = { n: "N", b: "B", r: "R", q: "Q", k: "K" };
const wingOf = (f) => (f <= 2 ? "queenside" : f >= 5 ? "kingside" : "centre");
const colourWord = (light) => (light ? "light-squared" : "dark-squared");
const list = (xs) => (xs.length <= 1 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs.at(-1)}`);

function read(fen) {
  const chess = new Chess(fen);
  const at = {};
  const all = [];
  chess.board().forEach((row, i) =>
    row.forEach((p, f) => {
      if (!p) return;
      const x = { t: p.type, c: p.color, f, r: 7 - i };
      at[sq(f, 7 - i)] = x;
      all.push(x);
    }),
  );
  return { chess, at, all, fen };
}

// ---------- features of one side ----------
function sideFeatures(P, c) {
  const o = other(c);
  const d = fwd(c);
  const my = P.all.filter((x) => x.t === "p" && x.c === c);
  const op = P.all.filter((x) => x.t === "p" && x.c === o);
  const on = (arr, f) => arr.filter((p) => p.f === f);
  const pawnAt = (arr, f, r) => arr.find((p) => p.f === f && p.r === r);

  const isolated = my.filter((p) => !on(my, p.f - 1).length && !on(my, p.f + 1).length);
  const doubledFiles = [...new Set(my.map((p) => p.f))].filter((f) => on(my, f).length > 1);
  const backward = my.filter((p) => {
    if (rel(c, p.r) < 1 || rel(c, p.r) > 3) return false;
    if (my.some((q) => Math.abs(q.f - p.f) === 1 && rel(c, q.r) <= rel(c, p.r))) return false;
    const stopAttacked = op.some((q) => Math.abs(q.f - p.f) === 1 && q.r === p.r + 2 * d);
    return stopAttacked && !on(op, p.f).length;
  });
  const blocked = my.filter((p) => pawnAt(op, p.f, p.r + d));
  // Chains: a blocked head and its diagonal supporters (from the 3rd rank on).
  const chains = [];
  for (const head of blocked) {
    for (const s of [-1, 1]) {
      const links = [head];
      let cur = head;
      for (;;) {
        const nxt = pawnAt(my, cur.f + s, cur.r - d);
        if (!nxt || rel(c, nxt.r) < 2) break;
        links.push(nxt);
        cur = nxt;
      }
      if (links.length > 1) chains.push({ head, base: links.at(-1), links, dir: Math.sign(head.f - links.at(-1).f) });
    }
  }
  // Longest first; between equals, the one with the more central base (Caro: e6–d5 over c6–d5).
  const centrality = (f) => (f === 3 || f === 4 ? 2 : f === 2 || f === 5 ? 1 : 0);
  chains.sort((a, b) => b.links.length - a.links.length || centrality(b.head.f) - centrality(a.head.f) || centrality(b.base.f) - centrality(a.base.f));
  const fixed = new Set([...blocked, ...chains.flatMap((ch) => ch.links)]);

  // Space: squares in the opponent's half covered by our pawns, plus advanced centre pawns.
  const covered = new Set();
  for (const p of my) for (const s of [-1, 1]) if (inside(p.f + s, p.r + d) && rel(c, p.r + d) >= 4) covered.add(sq(p.f + s, p.r + d));
  const space = covered.size + 2 * my.filter((p) => CENTRE.has(p.f) && rel(c, p.r) >= 4).length;

  const pieces = P.all.filter((x) => x.c === c && x.t !== "p");
  const king = P.all.find((x) => x.t === "k" && x.c === c);
  const kingWing = rel(c, king.r) <= 1 && king.f >= 6 ? "kingside" : rel(c, king.r) <= 1 && king.f <= 2 ? "queenside" : "centre";
  const qs = my.filter((p) => p.f <= 2).length;
  const ks = my.filter((p) => p.f >= 5).length;
  return { c, my, op, isolated, doubledFiles, backward, blocked, chains, fixed, space, pieces, king, kingWing, qs, ks };
}

// Supported squares in the opponent's half that their pawns can never attack.
function outposts(P, F, enemyBishops) {
  const { c, my, op } = F;
  const d = fwd(c);
  const out = [];
  for (const f of [2, 3, 4, 5])
    for (let r = 0; r < 8; r++) {
      const rr = rel(c, r);
      if (rr < 3 || rr > 5) continue;
      const here = P.at[sq(f, r)];
      if (here && (here.t === "p" || (here.c === c && here.t !== "n"))) continue;
      if (op.some((q) => Math.abs(q.f - f) === 1 && (c === "w" ? q.r > r : q.r < r))) continue;
      const support = my.filter((p) => Math.abs(p.f - f) === 1 && p.r === r - d);
      if (!support.length) continue;
      // Deep squares only matter when no enemy bishop can take the knight there.
      if (rr === 5 && enemyBishops.some((b) => isLight(b.f, b.r) === isLight(f, r))) continue;
      const score = (f === 3 || f === 4 ? 3 : 2) + support.length + (rr === 4 ? 1 : 0);
      out.push({ f, r, name: sq(f, r), support, score });
    }
  return out.sort((a, b) => b.score - a.score);
}

const KN = [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]];
function knightRoute(P, c, from, to) {
  const opPawnHits = new Set();
  for (const p of P.all.filter((x) => x.t === "p" && x.c !== c)) for (const s of [-1, 1]) opPawnHits.add(sq(p.f + s, p.r + fwd(p.c)));
  const start = sq(from.f, from.r);
  const goal = sq(to.f, to.r);
  const prev = { [start]: null };
  let frontier = [[from.f, from.r]];
  for (let depth = 0; depth < 3 && frontier.length; depth++) {
    const next = [];
    for (const [f, r] of frontier)
      for (const [df, dr] of KN) {
        const nf = f + df;
        const nr = r + dr;
        if (!inside(nf, nr)) continue;
        const n = sq(nf, nr);
        if (n in prev) continue;
        const occ = P.at[n];
        if (n !== goal && (occ || opPawnHits.has(n))) continue;
        if (n === goal && occ && occ.c === c) continue;
        prev[n] = sq(f, r);
        if (n === goal) {
          const path = [n];
          for (let x = prev[n]; x; x = prev[x]) path.unshift(x);
          return path;
        }
        next.push([nf, nr]);
      }
    frontier = next;
  }
  return null;
}

// Words for "you" (your plans) or "they" (what the opponent wants).
function voice(who) {
  const you = who === "you";
  return you
    ? { you, my: "your", My: "Your", op: "their", Op: "Their", opS: "theirs", v: (a) => a }
    : { you, my: "their", My: "Their", op: "your", Op: "Your", opS: "yours", v: (a, b) => b };
}

// ---------- plans ----------
function plansFor(P, me, them, who) {
  const w = voice(who);
  const brush = w.you ? "green" : "red";
  const c = me.c;
  const d = fwd(c);
  const dots = c === "b" ? "…" : "";
  const items = [];
  const add = (score, kind, text, arrows = []) => items.push({ score, kind, text, arrows });
  const pawnOf = (side, f, r) => {
    const x = P.at[sq(f, r)];
    return x?.t === "p" && x.c === side ? x : null;
  };
  // One of our pawns that can walk (forward, onto empty squares) to `f,r`.
  // Our own pieces in the way are reported (they have to move first).
  const pawnTo = (f, r) => {
    if (!inside(f, r) || P.at[sq(f, r)]) return null;
    const blockers = [];
    for (let k = 1; k <= 3; k++) {
      const pr = r - k * d;
      if (!inside(f, pr)) return null;
      const occ = P.at[sq(f, pr)];
      if (!occ) continue;
      if (occ.t === "p" && occ.c === c) {
        if (k === 3 && rel(c, pr) !== 1) return null;
        const path = [];
        for (let j = k === 3 ? 2 : 1; j < k; j++) path.push(sq(f, pr + j * d));
        return { from: sq(f, pr), to: sq(f, r), steps: k, blockers, pawn: occ, show: k === 3 ? `${dots}${sq(f, pr + 2 * d)}–${sq(f, r)}` : `${dots}${sq(f, r)}` };
      }
      if (occ.c !== c) return null;
      blockers.push(occ);
    }
    return null;
  };
  // A pawn that defends one of ours which an enemy pawn attacks must stay (c3 in the Advance French).
  const holdsAttacked = (p) =>
    [-1, 1].some((s) => {
      const def = pawnOf(c, p.f + s, p.r + d);
      return def && [-1, 1].some((t) => pawnOf(them.c, def.f + t, def.r + d));
    });
  const prep = (b) => (b.blockers.length ? ` (first move ${list(b.blockers.map((x) => `the ${x.t === "n" ? "knight" : x.t === "b" ? "bishop" : "piece"} on ${sq(x.f, x.r)}`))})` : "");
  // A break square two enemy pawns cover (with fewer of ours defending) just loses the pawn.
  const safe = (b) => {
    if (!b) return false;
    const f = FILES.indexOf(b.to[0]);
    const r = +b.to[1] - 1;
    const hits = [-1, 1].filter((s2) => pawnOf(them.c, f + s2, r + d)).length;
    const defs = [-1, 1].filter((s2) => pawnOf(c, f + s2, r - d)).length;
    return hits <= 1 || defs >= hits;
  };
  const chainWing = me.chains.find((ch) => CENTRE.has(ch.head.f))?.dir || 0;
  const onWing = (b) => (chainWing > 0 ? FILES.indexOf(b.to[0]) >= 4 : chainWing < 0 ? FILES.indexOf(b.to[0]) <= 3 : true);

  // 1. Pawn chains (closed centre).
  const opChain = them.chains.find((ch) => CENTRE.has(ch.head.f));
  const myChain = me.chains.find((ch) => CENTRE.has(ch.head.f));
  if (opChain) {
    const links = opChain.links.slice().reverse(); // base first
    const H = opChain.head;
    // Existing tension against a link is the main plan.
    const tension = links
      .map((L2) => ({ L2, p: [-1, 1].map((s) => pawnOf(c, L2.f + s, L2.r - d)).find(Boolean) }))
      .find((x) => x.p && x.L2 !== H);
    if (tension) {
      const t = sq(tension.L2.f, tension.L2.r);
      add(10, "target", w.v(
        `Pressure ${t}, the base of their chain: your ${sq(tension.p.f, tension.p.r)}-pawn already hits it — pile up pieces against ${t} and take on it when that wins a pawn or opens the ${FILES[tension.p.f]}-file.`,
        `They pressure ${t}, the base of your chain: their ${sq(tension.p.f, tension.p.r)}-pawn already hits it, pieces follow, and they take when it wins a pawn or opens the ${FILES[tension.p.f]}-file.`,
      ), [{ orig: sq(tension.p.f, tension.p.r), dest: t, brush }]);
    } else {
      for (const L2 of links.filter((x) => x !== H)) {
        const b = [-1, 1].map((s) => pawnTo(L2.f + s, L2.r - d)).find(safe);
        if (!b) continue;
        const t = sq(L2.f, L2.r);
        add(9, "break", w.v(
          `Undermine their chain at ${t}: the break ${b.show}${prep(b)} attacks the pawn that holds ${sq(H.f, H.r)} up.`,
          `They undermine your chain at ${t} with ${b.show}${prep(b)}.`,
        ), [{ orig: b.from, dest: b.to, brush }]);
        break;
      }
    }
    const base = links[0];
    if (!tension && rel(them.c, base.r) >= 3 && ![-1, 1].some((s) => pawnOf(them.c, base.f + s, base.r - fwd(them.c)))) {
      const t = sq(base.f, base.r);
      add(8, "target", w.v(
        `${t} is the base of their chain and no pawn protects it: pile up pieces against it (queen, knights, a rook on the half-open file) — if it falls, ${sq(H.f, H.r)} goes with it.`,
        `${t}, the base of your chain, has no pawn protection: they pile up pieces against it — keep it defended.`,
      ), [{ orig: t, brush: w.you ? "red" : "green" }]);
    }
    const hb = [-1, 1].map((s) => pawnTo(H.f + s, H.r - d)).find((b) => safe(b) && b.steps <= 2 && !holdsAttacked(b.pawn));
    if (hb) {
      add(6, "break", w.v(
        `The break ${hb.show}${prep(hb)} hits the head of their chain on ${sq(H.f, H.r)} and opens lines for your pieces.`,
        `Their break ${hb.show}${prep(hb)} hits the head of your chain on ${sq(H.f, H.r)}.`,
      ), [{ orig: hb.from, dest: hb.to, brush }]);
    }
  }
  // Lever against a blocked centre pawn that isn't part of a chain (e.g. …f5 against e4 in the King's Indian).
  if (!opChain) {
    const byCentre = (p) => (p.f === 3 || p.f === 4 ? 0 : 1);
    for (const E of them.blocked.filter((p) => CENTRE.has(p.f)).sort((a, b) => byCentre(a) - byCentre(b))) {
      const cands = [-1, 1].map((s) => pawnTo(E.f + s, E.r - d)).filter((x) => safe(x) && x.steps <= 2 && !holdsAttacked(x.pawn));
      const b = cands.find(onWing) || cands[0];
      if (!b) continue;
      const wing = FILES.indexOf(b.to[b.to.length - 2]) >= 4 ? "kingside" : "queenside";
      add(9, "break", w.v(
        `Your main break is ${b.show}${prep(b)}: it attacks ${sq(E.f, E.r)} and opens the ${FILES[FILES.indexOf(b.to[b.to.length - 2])]}-file for your play on the ${wing}.`,
        `Their main break is ${b.show}${prep(b)} against ${sq(E.f, E.r)} — be ready for it.`,
      ), [{ orig: b.from, dest: b.to, brush }]);
      break;
    }
  }
  // Tension we already have against their centre pawns.
  const theirCentre = them.my.filter((p) => (p.f === 3 || p.f === 4) && !them.blocked.includes(p) && rel(them.c, p.r) >= 2);
  for (const E of theirCentre) {
    const hit = [-1, 1].map((s2) => pawnOf(c, E.f + s2, E.r - d)).find(Boolean);
    if (!hit || items.some((i) => i.text.includes(`${sq(E.f, E.r)},`) || i.text.includes(`Pressure ${sq(E.f, E.r)}`))) continue;
    const opens = FILES[hit.f];
    add(8, "break", w.v(
      `Your ${sq(hit.f, hit.r)}-pawn already hits ${sq(E.f, E.r)}: keep the tension until taking (${dots}${opens}x${sq(E.f, E.r)}) opens the ${opens}-file or wins the centre for you — and don't let them take first on good terms.`,
      `Their ${sq(hit.f, hit.r)}-pawn hits ${sq(E.f, E.r)}: decide on your terms whether to take, push past or support it.`,
    ), [{ orig: sq(hit.f, hit.r), dest: sq(E.f, E.r), brush }]);
    break;
  }
  if (!items.some((i) => i.kind === "break")) {
    const levers = [];
    for (const E of theirCentre) {
      for (const s2 of [-1, 1]) {
        const b = pawnTo(E.f + s2, E.r - d);
        // One pawn move away (a double step from the start counts as one).
        const oneMove = b && (b.steps === 1 || (b.steps === 2 && rel(c, b.pawn.r) === 1));
        if (oneMove && safe(b) && !holdsAttacked(b.pawn)) levers.push({ b, E });
      }
    }
    levers.sort((x, y) => x.b.blockers.length - y.b.blockers.length || (CENTRE.has(FILES.indexOf(y.b.to[0])) ? 1 : 0) - (CENTRE.has(FILES.indexOf(x.b.to[0])) ? 1 : 0));
    if (levers.length) {
      const E = levers[0].E;
      const names = [...new Set(levers.filter((x) => x.E === E).map((x) => x.b.show + prep(x.b)))].slice(0, 2);
      add(8, "break", w.v(
        `Challenge the centre: ${names.join(" or ")} hits ${sq(E.f, E.r)} — the break that frees your pieces; prepare it, then strike.`,
        `Their central break: ${names.join(" or ")} against ${sq(E.f, E.r)}.`,
      ), levers.filter((x) => x.E === E).slice(0, 2).map((x) => ({ orig: x.b.from, dest: x.b.to, brush })));
    }
  }
  if (myChain) {
    const wing = myChain.dir > 0 ? "kingside" : "queenside";
    const names = list(myChain.links.slice().reverse().map((p) => sq(p.f, p.r)));
    add(7, "plan", w.v(
      `Your chain ${names} points to the ${wing}: that's where you have space — play on that wing and keep the centre closed.`,
      `Their chain ${names} points to the ${wing}: expect their play there.`,
    ), myChain.links.map((p) => ({ orig: sq(p.f, p.r), brush })));
    const B = myChain.base;
    if ([-1, 1].some((s) => pawnOf(them.c, B.f + s, B.r + d)))
      add(8, "hold", w.v(
        `Keep ${sq(B.f, B.r)} solid — it's attacked, and the whole chain stands on it (keep enough pieces defending it; recapture towards the centre).`,
        `They keep ${sq(B.f, B.r)} solid — the base of their chain.`,
      ));
  }

  // 2. Pawn tension that would leave an isolated pawn (e.g. …cxd4 cxd4).
  for (const M of me.my.filter((p) => CENTRE.has(p.f))) {
    const Q = [-1, 1].map((s) => pawnOf(them.c, M.f + s, M.r + d)).find(Boolean);
    if (!Q) continue;
    const R = [-1, 1].map((s) => pawnOf(c, M.f + s, M.r - d)).find(Boolean);
    if (!R) continue;
    const after = me.my.filter((p) => p !== R && p !== M).concat([{ f: M.f, r: M.r }]);
    const iso = !after.some((p) => Math.abs(p.f - M.f) === 1) && !them.my.some((p) => p !== Q && p.f === M.f);
    if (iso && M.f === 3) {
      const posts = [-1, 1].map((s2) => sq(M.f + s2, M.r + d)).join(" and ");
      add(7, "plan", w.v(
        `If they take on ${sq(M.f, M.r)}, recapture with the ${FILES[R.f]}-pawn: you get an isolated d-pawn — active pieces, ${posts} for your knights, attacking chances; keep pieces on.`,
        `If you take on ${sq(M.f, M.r)}, they recapture with the ${FILES[R.f]}-pawn and get an isolated d-pawn: activity for them now, a target for you later.`,
      ));
    }
  }

  // 3. Weak pawns.
  for (const p of them.isolated.filter((p) => CENTRE.has(p.f) && !me.my.some((q) => q.f === p.f))) {
    const block = sq(p.f, p.r + fwd(them.c));
    add(9, "target", w.v(
      `Their isolated ${sq(p.f, p.r)}-pawn is your target: blockade ${block} with a knight, trade minor pieces (each trade weakens it), then double rooks on the ${FILES[p.f]}-file.`,
      `Your isolated ${sq(p.f, p.r)}-pawn is their target: they blockade ${block}, trade minor pieces and double rooks on the ${FILES[p.f]}-file — keep pieces on.`,
    ), [{ orig: block, brush }, { orig: sq(p.f, p.r), brush: "red" }]);
  }
  for (const p of me.isolated.filter((p) => CENTRE.has(p.f) && !them.my.some((q) => q.f === p.f))) {
    const posts = [-1, 1].map((s) => sq(p.f + s, p.r + d)).filter((x) => !P.at[x] || P.at[x].c !== c);
    if (w.you)
      add(8, "plan", `Your isolated ${sq(p.f, p.r)}-pawn is a strength while pieces are on: use ${list(posts)} for your knights, aim at their king, and push ${dots}${sq(p.f, p.r + d)} when it opens lines. Avoid trades.`, posts.map((x) => ({ orig: x, brush })));
  }
  for (const p of them.backward) {
    const front = sq(p.f, p.r + fwd(them.c));
    add(8, "target", w.v(
      `Their ${sq(p.f, p.r)}-pawn is backward on the half-open ${FILES[p.f]}-file: aim rooks and queen at it and put a piece on ${front} in front of it.`,
      `Your ${sq(p.f, p.r)}-pawn is backward: they aim at it and want ${front}.`,
    ), [{ orig: sq(p.f, p.r), brush: w.you ? "red" : "green" }, { orig: front, brush }]);
  }
  for (const p of me.backward) {
    if (w.you) add(6, "hold", `Your ${sq(p.f, p.r)}-pawn is backward: keep ${sq(p.f, p.r + d)} under control and free it with ${dots}${sq(p.f, p.r + d)} when it's safe.`);
  }
  for (const f of them.doubledFiles) {
    const front = them.my.filter((p) => p.f === f).sort((a, b) => rel(them.c, b.r) - rel(them.c, a.r))[0];
    add(6, "target", w.v(
      `Their doubled ${FILES[f]}-pawns are a long-term weakness: fix them, attack the front one on ${sq(front.f, front.r)} and steer towards an endgame.`,
      `Your doubled ${FILES[f]}-pawns are their long-term target — in return you have the open lines; keep pieces active.`,
    ), [{ orig: sq(front.f, front.r), brush }]);
  }
  for (const f of me.doubledFiles) {
    const open = [f - 1, f + 1].filter((g) => inside(g, 0) && !me.my.some((p) => p.f === g) && them.my.some((p) => p.f === g));
    if (w.you) add(5, "file", `Your doubled ${FILES[f]}-pawns cover the centre${open.length ? ` and give your rooks the half-open ${FILES[open[0]]}-file (${dots}R${FILES[open[0]]}${c === "w" ? 1 : 8})` : ""} — use the activity, avoid pawn endgames.`);
  }

  // 4. Outposts, with a knight route.
  const enemyBishops = them.pieces.filter((x) => x.t === "b");
  const posts = outposts(P, me, enemyBishops);
  const knights = me.pieces.filter((x) => x.t === "n");
  for (const o of posts.slice(0, 3)) {
    const there = P.at[o.name];
    if (there && there.c === c && there.t === "n") {
      add(7, "outpost", w.v(`Your knight on ${o.name} sits on an outpost no pawn can chase — keep it; don't swap it for a bad bishop.`, `Their knight on ${o.name} sits on an outpost — trade it off when you can.`));
      break;
    }
    const routes = knights.map((k) => knightRoute(P, c, k, o)).filter(Boolean).sort((a, b) => a.length - b.length);
    if (!routes.length) continue;
    const r = routes[0];
    const sup = sq(o.support[0].f, o.support[0].r);
    add(7, "outpost", w.v(
      `Outpost on ${o.name}: supported by your ${sup}-pawn and no pawn of theirs can chase a knight away — route ${dots}N${r.join("–")}.`,
      `They eye an outpost on ${o.name} (supported by ${sup}, no pawn of yours can chase it): ${dots}N${r.join("–")}. Keep it covered or trade the knight that lands there.`,
    ), r.slice(1).map((x, i) => ({ orig: r[i], dest: x, brush })));
    break;
  }

  // 5. Bishops: bad ones, the fianchetto defender, the pair.
  const isFian = (b) => (b.f === 1 || b.f === 6) && rel(b.c, b.r) === 1;
  const bishops = me.pieces.filter((x) => x.t === "b");
  const theirBishops = them.pieces.filter((x) => x.t === "b");
  const blockersOf = (side, light) => [...side.fixed].filter((p) => CENTRE.has(p.f) && isLight(p.f, p.r) === light);
  // A bishop is bad when it stands behind its own fixed pawns on its colour (not when it's already outside the chain).
  const behind = (b, bl) => bl.length >= 2 && rel(b.c, b.r) < Math.min(...bl.map((p) => rel(b.c, p.r)));
  for (const b of bishops.filter((b) => !isFian(b))) {
    const light = isLight(b.f, b.r);
    const bl = blockersOf(me, light);
    if (!behind(b, bl)) continue;
    const routes = [];
    if (b.f === 2 && rel(c, b.r) === 0) {
      if (pawnOf(c, 1, b.r + d) && !P.at[sq(1, b.r + 2 * d)] && !P.at[sq(0, b.r + 2 * d)]) routes.push(`${dots}b${rel(c, b.r + 2 * d) + 1 === 3 ? 3 : 6} and ${dots}Ba${c === "w" ? 3 : 6}`.replace(/b(3|6)/, (m, x) => `b${c === "w" ? 3 : 6}`));
      if (!P.at[sq(3, b.r + d)] && !P.at[sq(2, b.r + 2 * d)] && !P.at[sq(1, b.r + 3 * d)]) routes.push(`${dots}B${c === "w" ? "d2" : "d7"}–${c === "w" ? "b4" : "b5"}`);
    }
    const same = theirBishops.find((x) => isLight(x.f, x.r) === light);
    const bsq = sq(b.f, b.r);
    const routeArrows = routes.length && routes.at(-1).includes("–")
      ? [{ orig: bsq, dest: sq(3, b.r + d), brush }, { orig: sq(3, b.r + d), dest: sq(1, b.r + 3 * d), brush }]
      : routes.length ? [{ orig: bsq, dest: sq(0, b.r + 2 * d), brush }] : [];
    if (w.you)
      add(6, "trade", `Your ${colourWord(light)} bishop is hemmed in by your pawns on ${list(bl.map((p) => sq(p.f, p.r)))}: ${same ? `trade it for their ${colourWord(light)} bishop` : "bring it outside the chain"}${routes.length ? ` (${routes.join(" or ")})` : ""}.`, [{ orig: bsq, brush }, ...routeArrows]);
    else add(4, "trade", `They want to trade their bad ${colourWord(light)} bishop${routes.length ? ` (${routes.join(" or ")})` : ""} — don't make it easy.`, [{ orig: bsq, brush }, ...routeArrows]);
  }
  for (const b of theirBishops.filter((b) => !isFian(b))) {
    const light = isLight(b.f, b.r);
    const bl = blockersOf(them, light);
    if (!behind(b, bl) || !w.you) continue;
    const mine = bishops.find((x) => isLight(x.f, x.r) === light);
    add(7, "trade", `Their ${colourWord(light)} bishop is bad (stuck behind ${list(bl.map((p) => sq(p.f, p.r)))}): ${mine ? `don't trade your ${colourWord(light)} bishop for it — ` : ""}aim for a good knight against that bad bishop.`, [{ orig: sq(b.f, b.r), brush: "red" }, ...bl.map((p) => ({ orig: sq(p.f, p.r), brush: "paleGrey" }))]);
  }
  const fian = (side) => {
    for (const bf of [6, 1]) {
      const br = side.c === "w" ? 1 : 6;
      const b = P.at[sq(bf, br)];
      const p = P.at[sq(bf, br + fwd(side.c))];
      if (b?.t === "b" && b.c === side.c && p?.t === "p" && p.c === side.c && Math.abs(side.king.f - bf) <= 1 && rel(side.c, side.king.r) === 0) return b;
    }
    return null;
  };
  const tf = fian(them);
  if (tf) {
    const light = isLight(tf.f, tf.r);
    const mine = bishops.find((x) => isLight(x.f, x.r) === light);
    if (mine && me.pieces.some((x) => x.t === "q")) {
      const how = c === "w" ? (light ? "Qd2 and Bh6 is not possible — use Qc1/Bh3" : "Qd2 + Be3–h6") : light ? "…Qd7 + …Bh3" : "…Qd7 + …Be6–h3";
      add(7, "trade", w.v(`Trade off their fianchetto bishop on ${sq(tf.f, tf.r)} (${how}): it's their king's key defender.`, `They want to trade off your fianchetto bishop on ${sq(tf.f, tf.r)} (${how}) — keep it.`), [{ orig: sq(tf.f, tf.r), brush: "red" }]);
    }
  }
  const mf = fian(me);
  if (mf && w.you) add(5, "keep", `Keep your bishop on ${sq(mf.f, mf.r)}: it guards your king and works along the long diagonal — don't give it up cheaply.`, [{ orig: sq(mf.f, mf.r), brush }]);
  const pair = (side) => side.pieces.filter((x) => x.t === "b").length >= 2;
  if (pair(me) && !pair(them)) add(5, "plan", w.v(`You have the bishop pair: open the position with pawn breaks.`, `They have the bishop pair: keep the position closed, trade one when you can.`));

  // 6. Space → trade or keep pieces.
  const diff = me.space - them.space;
  if (diff >= 3) add(5, "keep", w.v(`You have more space: keep pieces on — every trade helps the cramped side.`, `They have more space and avoid trades — swap pieces to free your game.`));
  else if (diff <= -3 && w.you && !items.some((i) => i.kind === "break"))
    add(5, "trade", `You have less space: trade a pair of minor pieces to free your game.`);

  // 7. Majorities, kings, files.
  const centreGone = !me.my.some((p) => p.f === 3 || p.f === 4) || !them.my.some((p) => p.f === 3 || p.f === 4);
  if (centreGone && me.qs > them.qs && them.ks >= me.ks)
    add(4, "plan", w.v(`Queenside majority (${me.qs} vs ${them.qs}): your long-term trump — trades bring you closer to an endgame where it makes a passed pawn.`, `Their queenside majority (${me.qs} vs ${them.qs}) is their endgame trump.`));
  if (me.kingWing !== "centre" && them.kingWing !== "centre" && me.kingWing !== them.kingWing) {
    const target = them.kingWing;
    const storm = [...new Set(me.my.filter((p) => (target === "kingside" ? p.f >= 5 : p.f <= 2)).map((p) => FILES[p.f]))].slice(0, 3);
    const stormArrows = me.my
      .filter((p) => (target === "kingside" ? p.f >= 5 : p.f <= 2) && rel(c, p.r) <= 2 && inside(p.f, p.r + 2 * d) && !P.at[sq(p.f, p.r + d)])
      .slice(0, 3)
      .map((p) => ({ orig: sq(p.f, p.r), dest: sq(p.f, p.r + 2 * d), brush }));
    add(9, "king", w.v(`Kings on opposite wings: it's a race — throw your ${list(storm)}-pawns at their king, keep the queens on.`, `Opposite-side castling: they storm your king — be faster on their wing.`), [...stormArrows, { orig: sq(them.king.f, them.king.r), brush: "red" }]);
  }
  if (me.kingWing === "centre" && w.you) {
    const rights = P.fen.split(" ")[2];
    if ((c === "w" ? /K/.test(rights) : /k/.test(rights)) && items.length < 3) add(3, "king", `Castle (${dots}O-O) before the centre opens.`);
  }
  const halfOpen = [2, 3, 4].filter((f) => !me.my.some((p) => p.f === f) && them.my.some((p) => p.f === f));
  for (const f of halfOpen.slice(0, 1)) {
    const tgt = them.my.filter((p) => p.f === f).sort((a, b) => rel(them.c, b.r) - rel(them.c, a.r))[0];
    if (items.some((i) => i.text.includes(sq(tgt.f, tgt.r)) || i.text.includes(`${FILES[f]}-file`))) continue;
    add(4, "file", w.v(`Half-open ${FILES[f]}-file: a rook on ${FILES[f]}${c === "w" ? 1 : 8} presses on ${sq(tgt.f, tgt.r)}.`, `They use the half-open ${FILES[f]}-file against ${sq(tgt.f, tgt.r)}.`), [{ orig: `${FILES[f]}${c === "w" ? 1 : 8}`, dest: sq(tgt.f, tgt.r), brush }]);
  }
  return items.sort((a, b) => b.score - a.score);
}

/** Describe the structure in a few words (for the heading). */
function structureName(P, W, B) {
  const centre = [3, 4].map((f) => [W.my.find((p) => p.f === f), B.my.find((p) => p.f === f)]);
  const locked = [...W.blocked, ...B.blocked].filter((p) => CENTRE.has(p.f));
  if (W.isolated.some((p) => p.f === 3 && !B.my.some((q) => q.f === 3))) return "isolated d-pawn (White)";
  if (B.isolated.some((p) => p.f === 3 && !W.my.some((q) => q.f === 3))) return "isolated d-pawn (Black)";
  if (locked.length >= 2) {
    const ws = W.chains[0];
    return ws ? `closed centre — White chain ${list(ws.links.slice().reverse().map((p) => sq(p.f, p.r)))}` : "closed centre";
  }
  if (!centre.some(([w, b]) => w || b)) return "open centre";
  if (W.my.some((p) => p.f === 2 && p.r === 3) && W.my.some((p) => p.f === 4 && p.r === 3) && !W.my.some((p) => p.f === 3)) return "Maróczy-type bind (c4 + e4)";
  if (!W.my.some((p) => p.f === 3) && B.my.some((p) => p.f === 3)) return "open c-/d-file (Sicilian type)";
  return "";
}

/**
 * Middlegame plans for `color` ("white" | "black") in the position `fen`:
 * { structure, mine: [{ kind, text, arrows }], theirs: [...] }
 */
export function middlegamePlans(fen, color, { max = 4, maxTheirs = 2, then = [] } = {}) {
  let P;
  try {
    // Analyse the settled position (after the expected reply and your next move) when given.
    let f2 = fen;
    if (then.length) {
      const ch = new Chess(fen);
      try {
        for (const m of then) ch.move(m);
        f2 = ch.fen();
      } catch {
        f2 = fen;
      }
    }
    P = read(f2);
  } catch {
    return null;
  }
  const W = sideFeatures(P, "w");
  const B = sideFeatures(P, "b");
  const me = color === "white" ? W : B;
  const them = color === "white" ? B : W;
  const pick = (xs, n) => {
    const out = [];
    const kinds = {};
    for (const x of xs) {
      if (out.length >= n) break;
      if ((kinds[x.kind] || 0) >= 2) continue;
      kinds[x.kind] = (kinds[x.kind] || 0) + 1;
      out.push(x);
    }
    return out;
  };
  return {
    structure: structureName(P, W, B),
    mine: pick(plansFor(P, me, them, "you"), max),
    theirs: pick(plansFor(P, them, me, "they"), maxTheirs),
  };
}
