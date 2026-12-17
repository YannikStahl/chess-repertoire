import { useMemo } from "react";
import { Chess } from "chess.js";
import { middlegamePlans } from "../../plans/structure.js";

const KIND = {
  target: "Target",
  break: "Break",
  outpost: "Outpost",
  trade: "Trade",
  keep: "Keep",
  hold: "Hold",
  king: "King",
  file: "File",
  plan: "Plan",
};

const pieceAt = (fen, square) => {
  try {
    const p = new Chess(fen).get(square);
    return p ? p.color + p.type : null;
  } catch {
    return null;
  }
};

/**
 * Middlegame plans for `color` in `fen` (see plans/structure.js). `then` are
 * moves to play first (the expected reply and your next move) so the plans
 * describe the settled position. Tapping a plan shows its arrows via onFocus.
 */
export default function PlanList({ fen, color, then = [], focused, onFocus, title = "Middlegame plan" }) {
  const plans = useMemo(() => {
    const r = middlegamePlans(fen, color, { then });
    if (!r) return null;
    // Arrows refer to the analysed position; on the board we show `fen`, so keep
    // only arrows whose starting piece stands there too (circles always fit).
    let settled = fen;
    if (then.length) {
      try {
        const ch = new Chess(fen);
        for (const m of then) ch.move(m);
        settled = ch.fen();
      } catch {
        settled = fen;
      }
    }
    const fit = (a) => !a.dest || pieceAt(settled, a.orig) === pieceAt(fen, a.orig);
    const clean = (xs, red) => xs.map((x) => ({ ...x, arrows: x.arrows.filter(fit).map((a) => (red ? { ...a, brush: "red" } : a)) }));
    return { ...r, mine: clean(r.mine, false), theirs: clean(r.theirs, true) };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fen, color, then.join(" ")]);

  if (!plans || (!plans.mine.length && !plans.theirs.length)) return null;
  const item = (x, i, side) => {
    const on = focused === x;
    const clickable = x.arrows.length > 0 && onFocus;
    return (
      <li key={`${side}${i}`}>
        <button
          className={`pl-item ${side}${on ? " on" : ""}${clickable ? "" : " flat"}`}
          onClick={() => clickable && onFocus(on ? null : x)}
          title={clickable ? "Show on the board" : undefined}
        >
          <span className={`pl-kind k-${x.kind}`}>{KIND[x.kind] || x.kind}</span>
          <span className="pl-text">{x.text}</span>
          {clickable && <span className="pl-eye">{on ? "◉" : "○"}</span>}
        </button>
      </li>
    );
  };
  return (
    <div className="plan-list">
      <div className="pl-head">
        <span className="ei-title">{title}</span>
        {plans.structure && <span className="pl-structure">{plans.structure}</span>}
      </div>
      {then.length > 0 && <p className="pl-after muted">After the usual continuation ({then.join(" ")}).</p>}
      {plans.mine.length > 0 && <ul className="pl-items">{plans.mine.map((x, i) => item(x, i, "mine"))}</ul>}
      {plans.theirs.length > 0 && (
        <>
          <div className="pl-sub">What your opponent wants</div>
          <ul className="pl-items">{plans.theirs.map((x, i) => item(x, i, "theirs"))}</ul>
        </>
      )}
    </div>
  );
}

/** The expected reply and your next move from a line-end note, as SAN. */
export function settleMoves(endText) {
  if (!endText) return [];
  const clean = (t) => (t || "").replace(/^\d+(\.|…)+/, "").replace(/[,.;]$/, "");
  const exp = clean((endText.match(/Expect (\S+)/) || [])[1]);
  const nxt = clean((endText.match(/Your plan: (\S+)/) || [])[1]);
  return [exp, nxt].filter(Boolean);
}
