// Small visual building blocks for the Insights dashboard. Every bar prints
// its value next to it, so the numbers are always readable without hovering
// (the hover title adds counts / sample sizes).

const clamp01 = (x) => Math.max(0, Math.min(1, x || 0));
export const pct = (x, digits = 0) => (x == null ? "—" : `${(x * 100).toFixed(digits)}%`);
export const num = (x, digits = 1) => (x == null ? "—" : x.toFixed(digits));

export function Bar({ frac, tone = "accent" }) {
  return (
    <span className="ib-track">
      <span className={`ib-fill ib-${tone}`} style={{ width: `${clamp01(frac) * 100}%` }} />
    </span>
  );
}

/** One labelled bar per row, value printed at the end. rows: [{label, frac, value, title?, tone?}] */
export function MeterList({ rows, empty = "No data yet." }) {
  if (!rows.length) return <p className="empty">{empty}</p>;
  return (
    <ul className="meter-list">
      {rows.map((r, i) => (
        <li key={r.key ?? i} title={r.title} tabIndex={r.title ? 0 : undefined}>
          <span className="mt-label">{r.label}</span>
          <Bar frac={r.frac} tone={r.tone} />
          <span className="mt-val">{r.value}</span>
        </li>
      ))}
    </ul>
  );
}

export function Legend({ items }) {
  return (
    <div className="ins-legend">
      {items.map((it) => (
        <span key={it.label} className="lg-item">
          <span className={`lg-swatch ib-${it.tone}`} />
          {it.label}
        </span>
      ))}
    </div>
  );
}

/**
 * You vs. opponents: two bars per row on a shared scale — you in the accent,
 * opponents in gray as the baseline. rows: [{label, a, b, fmt, title?}]
 */
export function PairList({ rows, labels = ["You", "Opponents"] }) {
  const max = Math.max(1e-9, ...rows.flatMap((r) => [r.a ?? 0, r.b ?? 0]));
  return (
    <>
      <Legend items={[{ label: labels[0], tone: "accent" }, { label: labels[1], tone: "muted" }]} />
      <ul className="pair-list">
        {rows.map((r) => (
          <li key={r.label} title={r.title} tabIndex={r.title ? 0 : undefined}>
            <span className="mt-label">{r.label}</span>
            <span className="pair-bars">
              <span className="pair-line">
                <Bar frac={(r.a ?? 0) / max} tone="accent" />
                <span className="mt-val">{r.a == null ? "—" : r.fmt(r.a)}</span>
              </span>
              <span className="pair-line">
                <Bar frac={(r.b ?? 0) / max} tone="muted" />
                <span className="mt-val dim">{r.b == null ? "—" : r.fmt(r.b)}</span>
              </span>
            </span>
          </li>
        ))}
      </ul>
    </>
  );
}

/** Thin win / draw / loss split. */
export function WdlBar({ w, d, l }) {
  const n = w + d + l;
  if (!n) return <span className="wdl-bar" />;
  return (
    <span className="wdl-bar" title={`${w} won · ${d} drawn · ${l} lost`}>
      {w > 0 && <span className="wdl-w" style={{ flexGrow: w }} />}
      {d > 0 && <span className="wdl-d" style={{ flexGrow: d }} />}
      {l > 0 && <span className="wdl-l" style={{ flexGrow: l }} />}
    </span>
  );
}

export function WdlLegend() {
  return <Legend items={[{ label: "Won", tone: "win" }, { label: "Drawn", tone: "draw" }, { label: "Lost", tone: "loss" }]} />;
}

export function Stat({ label, value, sub, title }) {
  return (
    <div className="ins-stat" title={title}>
      <span className="st-label">{label}</span>
      <span className="st-value">{value}</span>
      {sub && <span className="st-sub">{sub}</span>}
    </div>
  );
}

export function Section({ title, sub, wide, children, right }) {
  return (
    <section className={`panel ins-section${wide ? " wide" : ""}`}>
      <header className="ins-head">
        <div>
          <h2>{title}</h2>
          {sub && <p className="ins-sub">{sub}</p>}
        </div>
        {right}
      </header>
      {children}
    </section>
  );
}
