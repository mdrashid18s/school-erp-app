import { gcm } from "@noble/ciphers/aes.js";
import { p256 } from "@noble/curves/nist.js";
import { hkdf } from "@noble/hashes/hkdf.js";
import { sha256 } from "@noble/hashes/sha2.js";
import * as Crypto from "expo-crypto";
import * as SecureStore from "expo-secure-store";
import { API_SIGNING_KEY, API_URL } from "../config";

/**
 * The app's encrypted channel with the API (server side: App\Support\Security\AppChannel + EncryptedChannel).
 *
 * 1. Handshake (once, then kept until log out): a fresh P-256 key pair; the server answers with its own fresh key
 *    signed by its long-term signing key (checked here with EXPO_PUBLIC_API_SIGNING_KEY, so a fake server on the
 *    network cannot step in). Both sides derive the same AES-256 key with ECDH + HKDF-SHA256; it never travels.
 * 2. Every request: the login token, time, a one-time nonce, method and path go sealed (AES-256-GCM) in X-Enc-Auth;
 *    a JSON body is sealed too. 3. JSON answers come back sealed and are opened here.
 *
 * This works over plain http on the local network as well, so tokens and data are never readable on the Wi-Fi.
 */

// Some phones' JavaScript has no crypto.getRandomValues; the libraries need it for keys.
const g = globalThis as { crypto?: { getRandomValues?: <T extends ArrayBufferView>(a: T) => T } };
if (!g.crypto?.getRandomValues) {
  g.crypto = { ...(g.crypto ?? {}), getRandomValues: Crypto.getRandomValues as never };
}

const INFO = "school-erp/app-channel/v1";
const KEY = "app_channel";
const enc = new TextEncoder();
// Some phone JavaScript engines have TextEncoder but no TextDecoder: a small UTF-8 decoder then.
const dec = typeof TextDecoder !== "undefined" ? new TextDecoder() : { decode: utf8Decode };

function utf8Decode(b: Uint8Array): string {
  let out = "";
  for (let i = 0; i < b.length; ) {
    const c = b[i++];
    let cp = c;
    if (c >= 0xf0) cp = ((c & 0x07) << 18) | ((b[i++] & 0x3f) << 12) | ((b[i++] & 0x3f) << 6) | (b[i++] & 0x3f);
    else if (c >= 0xe0) cp = ((c & 0x0f) << 12) | ((b[i++] & 0x3f) << 6) | (b[i++] & 0x3f);
    else if (c >= 0xc0) cp = ((c & 0x1f) << 6) | (b[i++] & 0x3f);
    out += String.fromCodePoint(cp);
  }
  return out;
}

type Session = { id: string; key: Uint8Array; offset: number };
let current: Session | null = null;
let pending: Promise<Session> | null = null;

// ------------------------------------------------------------------ base64 (no Buffer on phones)
const B64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
export function toB64(bytes: Uint8Array): string {
  let out = "";
  for (let i = 0; i < bytes.length; i += 3) {
    const n = (bytes[i] << 16) | ((bytes[i + 1] ?? 0) << 8) | (bytes[i + 2] ?? 0);
    out += B64[(n >> 18) & 63] + B64[(n >> 12) & 63] + (i + 1 < bytes.length ? B64[(n >> 6) & 63] : "=") + (i + 2 < bytes.length ? B64[n & 63] : "=");
  }
  return out;
}
export function fromB64(s: string): Uint8Array {
  const clean = s.replace(/[^A-Za-z0-9+/]/g, "");
  const out = new Uint8Array(Math.floor((clean.length * 3) / 4));
  let o = 0;
  for (let i = 0; i < clean.length; i += 4) {
    const n = (B64.indexOf(clean[i]) << 18) | (B64.indexOf(clean[i + 1]) << 12) | ((B64.indexOf(clean[i + 2]) & 63) << 6) | (B64.indexOf(clean[i + 3]) & 63);
    if (o < out.length) out[o++] = (n >> 16) & 255;
    if (o < out.length) out[o++] = (n >> 8) & 255;
    if (o < out.length) out[o++] = n & 255;
  }
  return out;
}

// ------------------------------------------------------------------ AES-256-GCM: base64(iv || ciphertext || tag)
function seal(key: Uint8Array, plain: string, aad: string): string {
  const iv = Crypto.getRandomBytes(12);
  const ct = gcm(key, iv, enc.encode(aad)).encrypt(enc.encode(plain));
  const out = new Uint8Array(12 + ct.length);
  out.set(iv);
  out.set(ct, 12);
  return toB64(out);
}
function open(key: Uint8Array, sealed: string, aad: string): string {
  const raw = fromB64(sealed);
  return dec.decode(gcm(key, raw.slice(0, 12), enc.encode(aad)).decrypt(raw.slice(12)));
}

// ------------------------------------------------------------------ session
async function handshake(): Promise<Session> {
  const secret = p256.utils.randomSecretKey();
  const mine = p256.getPublicKey(secret, false); // 65 bytes, uncompressed
  const res = await fetch(`${API_URL}/secure/handshake`, {
    method: "POST",
    headers: { Accept: "application/json", "Content-Type": "application/json" },
    body: JSON.stringify({ key: toB64(mine) }),
  });
  const data = (await res.json().catch(() => ({}))) as { session?: string; key?: string; time?: number; signature?: string | null };
  if (!res.ok || !data.session || !data.key || !data.time) throw new Error("The secure connection could not be set up.");
  const theirs = fromB64(data.key);

  // The server proves it is the real one: its key, our key and the time, signed with its signing key.
  if (API_SIGNING_KEY) {
    const signed = new Uint8Array([...theirs, ...mine, ...enc.encode(String(data.time))]);
    // OpenSSL signs without the "low S" rule, so it is not required here; the signature is raw r||s (64 bytes).
    const ok = !!data.signature && p256.verify(fromB64(data.signature), signed, fromB64(API_SIGNING_KEY), { lowS: false, format: "compact" });
    if (!ok) throw new Error("The server could not prove who it is. Check your network.");
  } else if (!__DEV__) {
    throw new Error("EXPO_PUBLIC_API_SIGNING_KEY is missing in this build.");
  }

  const shared = p256.getSharedSecret(secret, theirs, true).slice(1); // the x coordinate
  const key = hkdf(sha256, shared, new Uint8Array([...mine, ...theirs]), enc.encode(INFO), 32);
  const session: Session = { id: data.session, key, offset: data.time - Date.now() };
  await SecureStore.setItemAsync(KEY, JSON.stringify({ id: session.id, key: toB64(key), offset: session.offset }), {
    keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
  });
  return session;
}

/** The secure session: from memory, from the secure store, or a new handshake (only one at a time). */
export async function session(): Promise<Session> {
  if (current) return current;
  if (!pending) {
    pending = (async () => {
      const saved = await SecureStore.getItemAsync(KEY).catch(() => null);
      if (saved) {
        try {
          const s = JSON.parse(saved) as { id: string; key: string; offset: number };
          return { id: s.id, key: fromB64(s.key), offset: s.offset };
        } catch {}
      }
      return handshake();
    })()
      .then((s) => (current = s))
      .finally(() => (pending = null));
  }
  return pending;
}

/** Forget the session (log out, or the server no longer knows it); the next request makes a new one. */
export async function resetSession(): Promise<void> {
  current = null;
  await SecureStore.deleteItemAsync(KEY).catch(() => {});
}

/** Re-sync with the server's clock (after ENC_STALE). */
export async function newSession(): Promise<void> {
  await resetSession();
  await session();
}

/** The path the server sees ("/api/v1/me?x=1") for a full URL. */
const pathOf = (url: string) => url.replace(/^https?:\/\/[^/]+/, "");

/**
 * Headers and body for one request. `nonce` is returned to open the answer with.
 * The login token is only inside X-Enc-Auth, never in a plain header.
 */
export async function sealRequest(method: string, url: string, token: string | null, body?: unknown) {
  const s = await session();
  const nonce = toB64(Crypto.getRandomBytes(18));
  const auth = seal(s.key, JSON.stringify({ t: token, ts: Date.now() + s.offset, n: nonce, m: method.toUpperCase(), p: pathOf(url) }), s.id);
  return {
    nonce,
    headers: { "X-Enc-Session": s.id, "X-Enc-Auth": auth } as Record<string, string>,
    body: body === undefined ? undefined : JSON.stringify({ enc: seal(s.key, JSON.stringify(body), nonce) }),
  };
}

/** Opens a sealed JSON answer ({enc}); anything else (an error from before the channel) is returned as it is. */
export async function openResponse<T>(data: unknown, nonce: string): Promise<T> {
  const sealed = (data as { enc?: unknown } | null)?.enc;
  if (typeof sealed !== "string") return data as T;
  const s = await session();
  return JSON.parse(open(s.key, sealed, nonce)) as T;
}
