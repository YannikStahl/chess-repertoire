// Study reminders on this phone. The phone subscribes to Web Push and keeps its
// subscription, reminder hour and time zone in reminders.json, which syncs to the
// private data repo. A scheduled workflow there (tools/reminder/) sends the
// notification on study days, listing the sessions the plan has for that day.
import { localStore } from "../sync/stores.js";
import { loadConfig, syncNow } from "../sync/sync.js";

export const VAPID_PUBLIC_KEY = import.meta.env?.VITE_VAPID_PUBLIC_KEY || "";
const FILE = "reminders.json";
const ID_KEY = "reminders.device";
const ICON = `${import.meta.env?.BASE_URL || "/"}icon-192.png`;

const isIos = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const isStandalone = () => window.matchMedia?.("(display-mode: standalone)").matches || navigator.standalone === true;

/** "ok", "ios-install" (iPhone: only from the home-screen app), "unsupported" or "nokey". */
export function pushSupport() {
  if (!VAPID_PUBLIC_KEY) return "nokey";
  if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) {
    return isIos() && !isStandalone() ? "ios-install" : "unsupported";
  }
  return "ok";
}

export const permission = () => (typeof Notification === "undefined" ? "default" : Notification.permission);

export function deviceId() {
  let id = localStorage.getItem(ID_KEY);
  if (!id) {
    id = Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
    localStorage.setItem(ID_KEY, id);
  }
  return id;
}

function keyBytes(s) {
  const b64 = s.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - (s.length % 4)) % 4);
  return Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
}
function sameKey(sub) {
  const k = sub?.options?.applicationServerKey;
  if (!k) return true;
  const a = new Uint8Array(k);
  const b = keyBytes(VAPID_PUBLIC_KEY);
  return a.length === b.length && a.every((x, i) => x === b[i]);
}
const timeZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone || "Europe/Berlin";

export async function readReminders() {
  return (await localStore.get(FILE)) || { version: 1, devices: {} };
}
export async function myReminder() {
  return (await readReminders()).devices?.[deviceId()] || null;
}

async function writeMine(patch) {
  const r = await readReminders();
  const id = deviceId();
  const cur = r.devices?.[id] || {};
  const next = { ...cur, name: loadConfig()?.device || cur.name || "phone", ...patch, updated: new Date().toISOString() };
  await localStore.put(FILE, { ...r, version: 1, devices: { ...(r.devices || {}), [id]: next } });
  syncNow({ progressOnly: true }).catch(() => {});
  return next;
}

async function subscription(create) {
  const reg = await navigator.serviceWorker.ready;
  let sub = await reg.pushManager.getSubscription();
  if (sub && !sameKey(sub)) {
    // Subscribed with an older server key: it can't receive our pushes any more.
    await sub.unsubscribe().catch(() => {});
    sub = null;
  }
  if (!sub && create) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(VAPID_PUBLIC_KEY) });
  return sub;
}

/** Ask for permission (must run from a tap), subscribe and store the record. */
export async function enableReminders(hour) {
  const perm = await Notification.requestPermission();
  if (perm !== "granted") {
    throw new Error(perm === "denied" ? "Notifications are blocked for this app — allow them in the phone's settings, then try again." : "Notifications weren't allowed.");
  }
  const sub = await subscription(true);
  return writeMine({ enabled: true, hour, tz: timeZone(), subscription: sub.toJSON(), silent: false });
}

export async function disableReminders() {
  const sub = await subscription(false).catch(() => null);
  if (sub) await sub.unsubscribe().catch(() => {});
  return writeMine({ enabled: false, subscription: null, silent: false });
}

export const setReminderHour = (hour) => writeMine({ hour, tz: timeZone(), silent: false });

/** On start: keep the stored subscription current (browsers renew them, a new server key needs a new one). */
export async function refreshReminder() {
  if (pushSupport() !== "ok" || permission() !== "granted") return;
  const mine = await myReminder();
  if (!mine?.enabled) return;
  const sub = await subscription(true);
  // silent: the reminder service doesn't send a confirmation for this background refresh
  if (sub.endpoint !== mine.subscription?.endpoint || timeZone() !== mine.tz) await writeMine({ subscription: sub.toJSON(), tz: timeZone(), silent: true });
}

/** A local notification, to see that notifications show up on this phone. */
export async function testNotification() {
  const reg = await navigator.serviceWorker.ready;
  await reg.showNotification("Study reminder", {
    body: "This is how reminders look. On study days they list your sessions, e.g. “Look 2/8 · c3/d4 · Alapin — ~20 min”.",
    icon: ICON,
    tag: "test",
  });
}
