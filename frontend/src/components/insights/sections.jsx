import { useMemo, useState } from "react";
import { figurine } from "../../chess-utils.js";
import {
  resultsByClass,
  colorComparison,
  endings,
  openingTable,
  prepStats,
  TYPE_LABELS,
  TYPE_SHORT,
  MOTIF_LABELS,
  PIECE_NAMES,
  HOW_LABELS,
  GLYPH,
  moveLabel,
  fmtDate,
} from "./stats.js";
import { Bar, MeterList, PairList, WdlBar, WdlLegend, Stat, Section, pct, num } from "./ui.jsx";

export const CLASS_LABEL = { bullet: "Bullet", blitz: "Blitz", rapid: "Rapid", daily: "Daily" };

// "1.e4 c5 2.Nf3" from a SAN list starting at the initial position.
export function lineText(sans) {
  return sans.map((s, i) => (i % 2 === 0 ? `${i / 2 + 1}.${figurine(s)}` : figurine(s))).join(" ");
}

function ScoreCell({ s }) {
  if (!s || !s.n) return <span className="muted">—</span>;
  return (
    <span className="score-cell" title={`${s.w} won · ${s.d} drawn · ${s.l} lost`}>
      <WdlBar w={s.w} d={s.d} l={s.l} />
      <span className="sc-pct">{pct(s.score)}</span>
      <span className="sc-n">{s.n}</span>
    </span>
  );
}

// ---------------------------------------------------------------- results
export function ResultsSection({ games }) {
  const rows = useMemo(() => resultsByClass(games), [games]);
  return (
    <Section
      title="Results by color"
      sub="Score counts a draw as half a point. Bar: won / drawn / lost; number of games on the right."
      right={<WdlLegend />}
    >
      {rows.length === 0 ? (
        <p className="empty">No games in this selection.</p>
      ) : (
        <table className="ins-table results-table">
          <thead>
            <tr>
              <th>Time control</th>
              <th>As White</th>
              <th>As Black</th>
              <th>Black − White</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.tclass}>
                <td>{CLASS_LABEL[r.tclass]}</td>
                <td><ScoreCell s={r.white} /></td>
                <td><ScoreCell s={r.black} /></td>
                <td>
                  {r.cmp.diff == null ? (
                    "—"
                  ) : (
                    <span className={r.cmp.clear ? "gap gap-clear" : "gap gap-noise"} title={`±${Math.round(r.cmp.se * 200)} points is the range chance alone would produce (2 standard errors)`}>
                      {r.cmp.diff > 0 ? "+" : "−"}
                      {Math.abs(Math.round(r.cmp.diff * 100))} pts
                      <span className="gap-tag">{r.cmp.clear ? "● real gap" : "○ could be chance"}</span>
                    </span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </Section>
  );
}

// ---------------------------------------------------------- white vs black
const COLOR_METRICS = [
  { key: "score", label: "Score", fmt: pct, max: 1, all: true },
  { key: "wp12", label: "Expected score after move 12", hint: "Engine evaluation of the position you get out of the opening, as a winning chance.", fmt: pct, max: 1 },
  { key: "worse12", label: "Clearly worse after move 12", hint: "Share of games where the engine gives you under 35% after move 12.", fmt: pct, max: 1, lowGood: true },
  { key: "eqScore", label: "Score from an equal position at move 12", hint: "Only games that were roughly level (35–65%) after move 12: how well you play the rest of the game.", fmt: pct, max: 1 },
  { key: "clk12", label: "Clock left after move 12", hint: "Share of your starting time still on the clock after your 12th move.", fmt: pct, max: 1 },
  { key: "acc", label: "Accuracy", fmt: (v) => v.toFixed(1), max: 100 },
  { key: "blunders", label: "Blunders per game", fmt: (v) => v.toFixed(2), lowGood: true },
  { key: "mistakes", label: "Mistakes per game", fmt: (v) => v.toFixed(2), lowGood: true },
  { key: "timeouts", label: "Games lost on time", fmt: pct, max: 1, all: true, lowGood: true },
  { key: "convert", label: "Winning positions converted", hint: "Of the games where you reached a winning chance of 85% or more, the share you won.", fmt: pct, max: 1 },
];

export function ColorSection({ games, tclass }) {
  const c = useMemo(() => colorComparison(games), [games]);
  return (
    <Section
      title="White vs Black: where does the gap come from?"
      sub={`Engine rows use analysed games only (${c.white.analysed} White, ${c.black.analysed} Black).${tclass === "all" ? " Pick one time control above for a cleaner comparison: bullet and rapid differ a lot." : ""}`}
    >
      <ul className="verdict">
        {c.verdict.map((l, i) => (
          <li key={i}>{l}</li>
        ))}
      </ul>
      <table className="ins-table color-table">
        <thead>
          <tr>
            <th />
            <th>♙ White</th>
            <th>♟ Black</th>
          </tr>
        </thead>
        <tbody>
          {COLOR_METRICS.map((m) => {
            const w = c.white[m.key];
            const b = c.black[m.key];
            const max = m.max ?? Math.max(1e-9, (w.v || 0), (b.v || 0)) * 1.15;
            return (
              <tr key={m.key}>
                <td className="cm-label" title={m.hint}>
                  {m.label}
                  {m.hint && <span className="hint-dot">?</span>}
                  <span className="cm-dir">{m.lowGood ? "lower is better" : ""}</span>
                </td>
                {[w, b].map((x, k) => (
                  <td key={k} title={`based on ${x.n} game${x.n === 1 ? "" : "s"}`}>
                    <span className="cm-cell">
                      <Bar frac={x.v == null ? 0 : x.v / max} />
                      <span className="mt-val">{x.v == null ? "—" : m.fmt(x.v)}</span>
                    </span>
                  </td>
                ))}
              </tr>
            );
          })}
        </tbody>
      </table>
    </Section>
  );
}

// ---------------------------------------------------------------- mistakes
export function MistakesSection({ ms }) {
  if (!ms.analysed) {
    return (
      <Section title="Your mistakes" wide>
        <p className="empty">No analysed games in this selection yet. Analysis runs in the background, newest games first.</p>
      </Section>
    );
  }
  const typeRows = ms.types.map((t) => ({ key: t.key, label: TYPE_LABELS[t.key] || t.key, frac: t.n / ms.serious, value: `${pct(t.n / ms.serious)}`, title: `${t.n} of ${ms.serious} mistakes and blunders` }));
  const lostMat = ms.types.filter((t) => t.key === "hung" || t.key === "allowedMate").reduce((a, t) => a + t.n, 0);
  const missed = ms.types.filter((t) => t.key === "missedWin" || t.key === "missedMate").reduce((a, t) => a + t.n, 0);
  const motifRows = (list, total) => list.map((m) => ({ key: m.key, label: MOTIF_LABELS[m.key] || m.key, frac: m.n / total, value: pct(m.n / total), title: `${m.n} of ${total}`, tone: "muted" }));
  const bucketRows = (rows) => {
    const max = Math.max(1e-9, ...rows.map((r) => r.rate || 0));
    return rows.map((r) => ({
      key: r.label,
      label: r.label,
      frac: (r.rate || 0) / max,
      value: r.moves >= 30 ? r.rate.toFixed(1) : "—",
      title: `${r.errors} mistakes/blunders in ${r.moves} moves${r.moves < 30 ? " (too few moves to rate)" : ""}`,
    }));
  };
  const hasClock = ms.clock.some((r) => r.moves > 0);
  const c = ms.conversion;
  return (
    <Section
      title="Your mistakes"
      sub={`From ${ms.analysed} analysed game${ms.analysed === 1 ? "" : "s"}${ms.analysed < ms.total ? ` (of ${ms.total} in this selection)` : ""}. Inaccuracy / mistake / blunder use Lichess's thresholds: losing 5 / 10 / 15 points of winning chance in one move.`}
      wide
    >
      <div className="stat-row">
        <Stat label="Accuracy" value={num(ms.acc.me)} sub={`opponents ${num(ms.acc.opp)}`} />
        <Stat label="Blunders per game" value={num(ms.perGame.me[2], 2)} sub={`opponents ${num(ms.perGame.opp[2], 2)}`} />
        <Stat label="Mistakes per game" value={num(ms.perGame.me[1], 2)} sub={`opponents ${num(ms.perGame.opp[1], 2)}`} />
        <Stat label="Inaccuracies per game" value={num(ms.perGame.me[0], 2)} sub={`opponents ${num(ms.perGame.opp[0], 2)}`} />
      </div>

      <div className="ins-cols">
        <div>
          <h3>When: by game phase</h3>
          <p className="ins-sub">Mistakes + blunders per 100 moves. Opening = first 10 moves; endgame = 6 or fewer pieces besides kings and pawns.</p>
          <PairList
            rows={ms.phase.map((p) => ({
              label: p.label,
              a: p.moves >= 30 ? p.rate : null,
              b: p.oppRate,
              fmt: (v) => v.toFixed(1),
              title: `you: ${p.errors} in ${p.moves} moves`,
            }))}
          />
        </div>
        <div>
          <h3>What kind</h3>
          <p className="ins-sub">Share of your {ms.serious} mistakes and blunders, by what the engine line shows.</p>
          <MeterList rows={typeRows} />
        </div>
      </div>

      {hasClock && (
        <div className="ins-cols">
          <div>
            <h3>Clock: time left when you moved</h3>
            <p className="ins-sub">Mistakes + blunders per 100 moves.</p>
            <MeterList rows={bucketRows(ms.clock)} />
          </div>
          <div>
            <h3>Pace: time spent on the move</h3>
            <p className="ins-sub">Mistakes + blunders per 100 moves.</p>
            <MeterList rows={bucketRows(ms.spent)} />
          </div>
        </div>
      )}

      <div className="ins-cols">
        <div>
          <h3>When you lost material, the tactic was…</h3>
          <p className="ins-sub">{lostMat} cases; a tactic can match several patterns.</p>
          <MeterList rows={motifRows(ms.motifs, lostMat)} empty="None detected." />
          <h3>When you missed a tactic, it was…</h3>
          <p className="ins-sub">{missed} cases.</p>
          <MeterList rows={motifRows(ms.missedMotifs, missed)} empty="None detected." />
        </div>
        <div>
          <h3>Piece you moved</h3>
          <p className="ins-sub">For your mistakes and blunders.</p>
          <MeterList rows={ms.pieces.map((p) => ({ key: p.key, label: PIECE_NAMES[p.key], frac: p.n / ms.serious, value: pct(p.n / ms.serious), title: `${p.n} of ${ms.serious}`, tone: "muted" }))} />
        </div>
      </div>

      <h3>Converting and defending</h3>
      <div className="stat-row">
        <Stat label="Winning positions converted" value={c.n ? pct(c.won / c.n) : "—"} sub={`${c.won} of ${c.n} games where you reached 85%+`} />
        <Stat label="Wins thrown away" value={c.thrown} sub={c.thrown ? `${c.thrownOnTime} of them lost or drawn on time` : "none"} />
        <Stat label="Opponent errors punished" value={ms.oppErrors ? pct(ms.punished / ms.oppErrors) : "—"} sub={`your next move kept the gain, ${ms.punished} of ${ms.oppErrors}`} />
        <Stat label="Lost on time, not worse" value={ms.timeouts.analysed ? `${ms.timeouts.notWorse} of ${ms.timeouts.analysed}` : "—"} sub="time losses where the position was equal or better" />
        <Stat label="Comebacks" value={ms.comebacks.n ? pct(ms.comebacks.saved / ms.comebacks.n) : "—"} sub={`saved ${ms.comebacks.saved} of ${ms.comebacks.n} games where you dropped to 15% or less`} />
      </div>
    </Section>
  );
}

// ----------------------------------------------------------- worst moments
export function WorstSection({ ms, onOpen }) {
  const [type, setType] = useState("all");
  const [limit, setLimit] = useState(12);
  const list = ms.worst.filter((e) => type === "all" || e.t === type);
  return (
    <Section title="Your biggest mistakes" sub="Click one to replay the position: your move in red, the engine's choice in green." wide>
      <div className="cat-filter ins-chips">
        {["all", ...ms.types.map((t) => t.key)].map((t) => (
          <button key={t} className={type === t ? "on" : ""} onClick={() => setType(t)}>
            {t === "all" ? "All" : TYPE_SHORT[t]}
          </button>
        ))}
      </div>
      {list.length === 0 ? (
        <p className="empty">None in this selection.</p>
      ) : (
        <ul className="worst-list">
          {list.slice(0, limit).map((e) => (
            <li key={e.game.id + e.p}>
              <button className="worst-item" onClick={() => onOpen(e.game.id, e.p)}>
                <span className={`w-move j${e.j}`}>
                  {figurine(moveLabel(e.p, e.san))}
                  {GLYPH[e.j]}
                </span>
                <span className="w-loss">−{e.l}%</span>
                <span className="w-type">
                  {TYPE_SHORT[e.t]}
                  {e.mo && e.mo.length ? ` · ${e.mo.join(", ")}` : ""}
                  {e.ftp ? " · after their error" : ""}
                </span>
                <span className="w-best">best {figurine(e.bs || "?")}</span>
                <span className="w-meta">
                  {CLASS_LABEL[e.game.tclass]} · {e.game.color === "white" ? "♙" : "♟"} vs {e.game.opp} · {e.game.family} · {fmtDate(e.game.end)}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {list.length > limit && (
        <button className="tb-btn ins-more" onClick={() => setLimit((l) => l + 24)}>
          Show more ({list.length - limit} left)
        </button>
      )}
    </Section>
  );
}

// ---------------------------------------------------------------- openings
function OpeningColumn({ games, color }) {
  const rows = useMemo(() => openingTable(games, color), [games, color]);
  const [open, setOpen] = useState(null);
  const [all, setAll] = useState(false);
  const shown = all ? rows : rows.slice(0, 10);
  return (
    <div>
      <h3>{color === "white" ? "♙ As White" : "♟ As Black"}</h3>
      {rows.length === 0 ? (
        <p className="empty">No games.</p>
      ) : (
        <table className="ins-table opening-table">
          <thead>
            <tr>
              <th>Opening (chess.com)</th>
              <th>Score</th>
              <th title="Engine: your winning chance after move 12">Move 12</th>
            </tr>
          </thead>
          <tbody>
            {shown.map((r) => (
              <OpeningRows key={r.name} r={r} open={open === r.name} onToggle={() => setOpen(open === r.name ? null : r.name)} />
            ))}
          </tbody>
        </table>
      )}
      {rows.length > 10 && (
        <button className="tb-btn ins-more" onClick={() => setAll((v) => !v)}>
          {all ? "Show top 10" : `Show all ${rows.length}`}
        </button>
      )}
    </div>
  );
}

function OpeningRows({ r, open, onToggle }) {
  const weak = r.n >= 10 && r.score < 0.45;
  return (
    <>
      <tr className="op-row" onClick={onToggle}>
        <td>
          <span className="op-caret">{r.vars.length > 1 ? (open ? "▾" : "▸") : ""}</span>
          {r.name}
          {weak && <span className="weak-tag">▼ weak</span>}
        </td>
        <td><ScoreCell s={r} /></td>
        <td title={`${r.wp12.n} analysed games`}>{r.wp12.v == null ? "—" : `${Math.round(r.wp12.v)}%`}</td>
      </tr>
      {open &&
        r.vars.map((v) => (
          <tr key={v.name} className="op-var">
            <td>{v.name.includes(": ") ? v.name.split(": ").slice(1).join(": ") : "(main line)"}</td>
            <td><ScoreCell s={v} /></td>
            <td>{v.wp12.v == null ? "—" : `${Math.round(v.wp12.v)}%`}</td>
          </tr>
        ))}
    </>
  );
}

export function OpeningsSection({ games }) {
  return (
    <Section title="Openings" sub="Grouped by chess.com's opening name; click a row for its variations. ▼ weak = scoring under 45% over 10+ games." wide right={<WdlLegend />}>
      <div className="ins-cols">
        <OpeningColumn games={games} color="white" />
        <OpeningColumn games={games} color="black" />
      </div>
    </Section>
  );
}

// -------------------------------------------------------------------- prep
const EXIT_LABELS = {
  opp: "Opponent played a move you haven't prepared",
  me: "You left your prepared line",
  end: "Your prep ran out",
  none: "Game ended while still in prep",
};

function PrepColumn({ games, color, onOpenInEditor }) {
  const p = useMemo(() => prepStats(games, color), [games, color]);
  const [more, setMore] = useState(false);
  const k = more ? 20 : 6;
  if (!p.n) return <div><h3>{color === "white" ? "♙ White repertoire" : "♟ Black repertoire"}</h3><p className="empty">No games.</p></div>;
  return (
    <div>
      <h3>{color === "white" ? "♙ White repertoire" : "♟ Black repertoire"}</h3>
      <div className="stat-row">
        <Stat label="Moves in prep" value={p.plies.v == null ? "—" : (p.plies.v / 2).toFixed(1)} sub="average per game" />
        <Stat label="Still in prep at move 5" value={pct(p.inBook5.v)} />
        <Stat label="At move 10" value={pct(p.inBook10.v)} />
      </div>
      <MeterList
        rows={["opp", "me", "end", "none"].map((key) => ({ key, label: EXIT_LABELS[key], frac: p.exits[key] / p.n, value: pct(p.exits[key] / p.n), title: `${p.exits[key]} of ${p.n} games`, tone: "muted" }))}
      />

      <h4>Unprepared opponent moves</h4>
      {p.gaps.length === 0 ? (
        <p className="empty">None — opponents stayed inside your lines.</p>
      ) : (
        <ul className="prep-list">
          {p.gaps.slice(0, k).map((g) => (
            <li key={g.key}>
              <span className="pl-line">
                {lineText(g.line.slice(0, -1))} <strong>{g.line.length % 2 ? `${(g.line.length + 1) / 2}.` : ""}{figurine(g.line[g.line.length - 1])}</strong>
              </span>
              <span className="pl-n" title={`${g.n} games, you scored ${pct(g.score)}`}>{g.n}× · {pct(g.score)}</span>
              <button className="tb-btn pl-open" onClick={() => onOpenInEditor(color, g.line)} title="Open this position in the editor to add your answer">Add answer</button>
            </li>
          ))}
        </ul>
      )}

      <h4>Where you leave your prep</h4>
      {p.deviations.length === 0 ? (
        <p className="empty">You always played your prepared moves.</p>
      ) : (
        <ul className="prep-list">
          {p.deviations.slice(0, k).map((d) => (
            <li key={d.key}>
              <span className="pl-line">
                {d.line.length > 1 ? lineText(d.line.slice(0, -1)) : "Move 1"}: prep {figurine(d.expected || "?")}, you played{" "}
                {d.played.map(([san, n]) => `${figurine(san)}${n > 1 ? ` (${n}×)` : ""}`).join(", ")}
              </span>
              <span className="pl-n" title={`${d.n} games, you scored ${pct(d.score)}`}>{d.n}× · {pct(d.score)}</span>
              <button className="tb-btn pl-open" onClick={() => onOpenInEditor(color, d.line.slice(0, -1))} title="Open this position in the editor">Open</button>
            </li>
          ))}
        </ul>
      )}
      {(p.gaps.length > 6 || p.deviations.length > 6) && (
        <button className="tb-btn ins-more" onClick={() => setMore((v) => !v)}>{more ? "Show fewer" : "Show more"}</button>
      )}

      {p.byLabel.length > 0 && (
        <>
          <h4>By your labels</h4>
          <table className="ins-table">
            <thead>
              <tr>
                <th>Label</th>
                <th>Score</th>
                <th title="Engine: your winning chance after move 12">Move 12</th>
              </tr>
            </thead>
            <tbody>
              {p.byLabel.map((l) => (
                <tr key={l.name}>
                  <td>{l.name}</td>
                  <td><ScoreCell s={l} /></td>
                  <td>{l.wp12.v == null ? "—" : `${Math.round(l.wp12.v)}%`}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </div>
  );
}

export function PrepSection({ games, onOpenInEditor }) {
  return (
    <Section title="Your repertoire in practice" sub="Each game followed through your stored repertoire (transpositions and setups count) until it left your prep." wide>
      <div className="ins-cols">
        <PrepColumn games={games} color="white" onOpenInEditor={onOpenInEditor} />
        <PrepColumn games={games} color="black" onOpenInEditor={onOpenInEditor} />
      </div>
    </Section>
  );
}

// ----------------------------------------------------------------- endings
export function EndingsSection({ games }) {
  const e = useMemo(() => endings(games), [games]);
  const rows = (part, tone) => part.rows.map((r) => ({ key: r.how, label: HOW_LABELS[r.how] || r.how, frac: r.n / part.n, value: `${r.n} · ${pct(r.n / part.n)}`, tone }));
  return (
    <Section title="How your games end">
      <div className="ins-cols">
        <div>
          <h3>Wins ({e.win.n})</h3>
          <MeterList rows={rows(e.win, "win")} />
        </div>
        <div>
          <h3>Losses ({e.loss.n})</h3>
          <MeterList rows={rows(e.loss, "loss")} />
          {e.draw.n > 0 && (
            <>
              <h3>Draws ({e.draw.n})</h3>
              <MeterList rows={rows(e.draw, "draw")} />
            </>
          )}
        </div>
      </div>
    </Section>
  );
}

// ------------------------------------------------------------------- games
export function GamesSection({ games, onOpen }) {
  const [limit, setLimit] = useState(25);
  return (
    <Section title="Games" sub="Most recent first. Click to review." wide>
      <table className="ins-table games-table">
        <thead>
          <tr>
            <th>Date</th>
            <th>Opponent</th>
            <th>Result</th>
            <th>Opening</th>
            <th title="Your accuracy (engine)">Acc.</th>
            <th title="Your mistakes / blunders">?/??</th>
          </tr>
        </thead>
        <tbody>
          {games.slice(0, limit).map((g) => (
            <tr key={g.id} className="gm-row" onClick={() => onOpen(g.id, null)}>
              <td>{fmtDate(g.end)} <span className="muted">{CLASS_LABEL[g.tclass]}</span></td>
              <td>{g.color === "white" ? "♙" : "♟"} {g.opp} <span className="muted">{g.oppRating}</span></td>
              <td>
                <span className={`res res-${g.result}`}>{g.result === "win" ? "Won" : g.result === "loss" ? "Lost" : "Draw"}</span>{" "}
                <span className="muted">{(HOW_LABELS[g.how] || g.how).toLowerCase()}</span>
              </td>
              <td className="gm-open">{g.opening}</td>
              <td>{g.d ? num(g.d.acc[0]) : <span className="muted">…</span>}</td>
              <td>{g.d ? `${g.d.cnt[0][1]} / ${g.d.cnt[0][2]}` : ""}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {games.length > limit && (
        <button className="tb-btn ins-more" onClick={() => setLimit((l) => l + 50)}>
          Show more ({games.length - limit} left)
        </button>
      )}
    </Section>
  );
}
