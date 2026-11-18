import Constants from "expo-constants";
import { AppState, Platform } from "react-native";
import { api } from "./api/client";

/**
 * The audit log's app side: every screen opened and every button / link pressed is sent to the school
 * (POST /me/activity, in batches, over the encrypted channel). The server adds who, their role, the IP and the time;
 * API calls themselves are logged by the server. Nothing typed into a form is ever sent, only what was pressed.
 *
 * Works only while someone is signed in (AuthProvider switches it on and off); events before sign-in are dropped.
 */

type ActivityEvent = {
  type: "screen" | "click";
  screen: string;
  target?: string;
  at: number;
  meta?: Record<string, string | number | boolean | null>;
};

const BATCH = 50; // the server takes at most 50 at a time
const KEEP = 300; // offline: keep the newest few hundred, never grow without end
const EVERY_MS = 15_000;

const DEVICE = `${Platform.OS} ${String(Platform.Version)} · app ${Constants.expoConfig?.version ?? "?"}`;

let enabled = false;
let queue: ActivityEvent[] = [];
let screen = "/";
let timer: ReturnType<typeof setTimeout> | null = null;
let sending: Promise<void> | null = null;

/** On at sign-in, off at sign-out (what is still waiting is dropped, so it never goes out under someone else's login). */
export function setActivityTracking(on: boolean): void {
  enabled = on;
  if (!on) {
    queue = [];
    if (timer) clearTimeout(timer);
    timer = null;
  }
}

/** A screen was opened. `meta`: route params and, for a parent, which child the screen is about. */
export function trackScreen(path: string, meta?: ActivityEvent["meta"]): void {
  screen = path || "/";
  push({ type: "screen", screen, at: Date.now(), meta: meta && Object.keys(meta).length ? meta : undefined });
}

/** Something was pressed on the current screen. */
export function trackClick(label: string): void {
  const target = label.replace(/\s+/g, " ").trim().slice(0, 120) || "(no label)";
  push({ type: "click", screen, target, at: Date.now() });
}

/** Send what is waiting now (also called before log out, while the login still works). */
export function flushActivity(): Promise<void> {
  if (sending) return sending;
  if (!enabled || queue.length === 0) return Promise.resolve();
  const batch = queue.splice(0, BATCH);
  sending = api("/me/activity", { body: { events: batch, device: DEVICE } })
    .then(() => undefined)
    .catch(() => {
      // Offline or the server said no: put them back once (newest kept), they go with the next batch.
      if (enabled) queue = [...batch, ...queue].slice(-KEEP);
    })
    .finally(() => {
      sending = null;
      if (queue.length) schedule();
    });
  return sending;
}

function push(e: ActivityEvent): void {
  if (!enabled) return;
  queue.push(e);
  if (queue.length > KEEP) queue = queue.slice(-KEEP);
  if (queue.length >= 20) void flushActivity();
  else schedule();
}

function schedule(): void {
  if (timer) return;
  timer = setTimeout(() => {
    timer = null;
    void flushActivity();
  }, EVERY_MS);
}

// The app going to the background may be the last chance for a while: send now.
AppState.addEventListener("change", (s) => {
  if (s !== "active") void flushActivity();
});
