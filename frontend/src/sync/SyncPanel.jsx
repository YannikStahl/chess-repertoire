import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { loadConfig, saveConfig, syncNow, syncStatus, encodeSetup } from "./sync.js";
import "./sync.css";

export const PHONE_URL = import.meta.env?.VITE_PHONE_URL || "https://yannikstahl.github.io/chess-repertoire/";
const TOKEN_URL = "https://github.com/settings/personal-access-tokens/new";
// The phone build is public: it doesn't carry the repo name (the setup link brings it).
const DEFAULT_REPO = import.meta.env?.VITE_STANDALONE === "1" ? "" : "YannikStahl/chess-repertoire-data";

export function useSyncStatus() {
  const [s, setS] = useState(syncStatus());
  useEffect(() => {
    const on = (e) => setS(e.detail);
    window.addEventListener("sync-status", on);
    return () => window.removeEventListener("sync-status", on);
  }, []);
  return s;
}

function ago(iso) {
  if (!iso) return "never";
  const s = (Date.now() - new Date(iso)) / 1000;
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.round(s / 60)} min ago`;
  if (s < 86400) return `${Math.round(s / 3600)} h ago`;
  return new Date(iso).toLocaleDateString();
}

export function SyncButton({ desktop = false, compact = false }) {
  const s = useSyncStatus();
  const [open, setOpen] = useState(false);
  const [, tick] = useState(0);
  useEffect(() => {
    const t = setInterval(() => tick((x) => x + 1), 30000);
    return () => clearInterval(t);
  }, []);
  const label =
    s.state === "off" ? "Set up sync" : s.state === "syncing" ? "Syncing…" : s.state === "offline" ? "Offline" : s.state === "error" ? "Sync error" : `Synced ${ago(s.last)}`;
  return (
    <>
      <button className={`tb-btn sync-btn sync-${s.state}`} onClick={() => setOpen(true)} title={s.error || label}>
        <i className="sync-dot" />
        {!compact && label}
      </button>
      {open && <SyncDialog desktop={desktop} onClose={() => setOpen(false)} />}
    </>
  );
}

export function SyncDialog({ desktop, onClose }) {
  const s = useSyncStatus();
  const cfg = loadConfig();
  const [form, setForm] = useState({ repo: cfg?.repo || DEFAULT_REPO, token: cfg?.token || "", device: cfg?.device || (desktop ? "laptop" : "phone"), branch: cfg?.branch || "main" });
  const [result, setResult] = useState(null);
  const [qr, setQr] = useState(null);
  const [showLink, setShowLink] = useState(false);
  const link = cfg ? `${PHONE_URL}#setup=${encodeSetup(cfg)}` : null;

  useEffect(() => {
    if (desktop && link) QRCode.toDataURL(link, { margin: 1, width: 260, errorCorrectionLevel: "M" }).then(setQr).catch(() => setQr(null));
  }, [desktop, link]);

  async function run() {
    setResult(null);
    try {
      const r = await syncNow();
      setResult(r ? `Done — ${r.pulled.length ? `updated here: ${r.pulled.join(", ")}` : "nothing new here"}; ${r.pushed.length ? `uploaded: ${r.pushed.join(", ")}` : "nothing to upload"}.` : null);
    } catch (e) {
      setResult(e.message);
    }
  }
  function save(e) {
    e.preventDefault();
    if (!form.repo.includes("/") || !form.token.trim()) return setResult("Fill in the repo (owner/name) and the token.");
    saveConfig({ repo: form.repo.trim(), token: form.token.trim(), device: form.device.trim() || (desktop ? "laptop" : "phone"), branch: form.branch.trim() || "main" });
    run();
  }

  return (
    <div className="modal-back" onClick={onClose}>
      <div className="modal sync-modal" onClick={(e) => e.stopPropagation()}>
        <header className="modal-head">
          <h2>Sync with GitHub</h2>
          <button className="tb-btn" onClick={onClose}>✕</button>
        </header>
        <p className="muted">
          Your lines, course and study progress live in a private GitHub repo. Every device syncs with it; progress from two devices is merged, so studying offline loses nothing.
        </p>
        {cfg && (
          <div className={`sync-state-box ${s.state}`}>
            <div>
              <b>{s.state === "syncing" ? "Syncing…" : s.state === "error" ? "Last sync failed" : s.state === "offline" ? "Offline" : "Connected"}</b> · {cfg.repo} · last sync {ago(s.last)}
            </div>
            {s.error && <div className="sync-err">{s.error}</div>}
            {s.conflicts?.length > 0 && <div className="muted">Lines changed on GitHub and here — your desktop version was kept: {s.conflicts.join(", ")}</div>}
            {result && <div className="muted">{result}</div>}
            <div className="sync-actions">
              <button className="btn" onClick={run} disabled={s.state === "syncing"}>
                ↻ Sync now
              </button>
              <button
                className="btn ghost"
                onClick={() => {
                  if (window.confirm("Disconnect this device? Its local data stays; it just stops syncing.")) saveConfig(null);
                }}
              >
                Disconnect
              </button>
            </div>
          </div>
        )}

        {desktop && cfg && (
          <section className="phone-setup">
            <h3>Set up your phone</h3>
            <div className="phone-setup-row">
              {qr ? <img src={qr} alt="Setup QR code" width="200" height="200" /> : <div className="qr-missing">QR…</div>}
              <ol>
                <li>Scan the code with your phone's camera. It opens the study app and connects it — no typing.</li>
                <li>
                  Add it to your home screen: iPhone — Share → <i>Add to Home Screen</i>; Android — ⋮ → <i>Install app</i>.
                </li>
                <li>Study anywhere; progress syncs when you're online.</li>
              </ol>
            </div>
            <p className="muted">The code contains your token — only scan it with your own phone. {" "}
              <button className="link-btn" onClick={() => setShowLink((v) => !v)}>{showLink ? "Hide link" : "Show link"}</button>
            </p>
            {showLink && <input className="sync-input mono" readOnly value={link} onFocus={(e) => e.target.select()} />}
          </section>
        )}

        <details className="sync-setup" open={!cfg}>
          <summary>{cfg ? "Change repo or token" : "Connect this device"}</summary>
          {!cfg && !desktop && <p className="muted">Easiest: open the desktop app → Sync → scan the QR code. Or enter the details below.</p>}
          <ol className="token-steps">
            <li>
              Create a token on GitHub:{" "}
              <a href={TOKEN_URL} target="_blank" rel="noreferrer">
                new fine-grained token
              </a>
              .
            </li>
            <li>Repository access → <i>Only select repositories</i> → <b>{form.repo.split("/")[1] || "your data repo"}</b>.</li>
            <li>Permissions → Repository permissions → <b>Contents: Read and write</b>. Expiration: up to you (a year is fine).</li>
            <li>Generate, copy, paste it here.</li>
          </ol>
          <form onSubmit={save} className="sync-form">
            <label>
              Repo
              <input className="sync-input" value={form.repo} onChange={(e) => setForm({ ...form, repo: e.target.value })} placeholder="owner/name" />
            </label>
            <label>
              Token
              <input className="sync-input mono" type="password" value={form.token} onChange={(e) => setForm({ ...form, token: e.target.value })} placeholder="github_pat_…" autoComplete="off" />
            </label>
            <label>
              This device
              <input className="sync-input" value={form.device} onChange={(e) => setForm({ ...form, device: e.target.value })} placeholder="laptop / phone" />
            </label>
            <button className="btn primary" type="submit">
              Save & sync
            </button>
          </form>
        </details>
      </div>
    </div>
  );
}
