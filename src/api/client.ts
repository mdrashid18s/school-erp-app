import * as SecureStore from "expo-secure-store";
import { API_ORIGIN, API_URL } from "../config";

export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public errors?: Record<string, string[]>,
  ) {
    super(message);
  }
}

const KEY_TOKEN = "token";
const KEY_SCHOOL = "school_code";

// The login token lives in the phone's secure store (Android Keystore / iOS Keychain), readable only while the phone
// is unlocked and never copied into a backup or onto another device.
const SECURE: SecureStore.SecureStoreOptions = { keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY };

export const storage = {
  token: () => SecureStore.getItemAsync(KEY_TOKEN, SECURE),
  school: () => SecureStore.getItemAsync(KEY_SCHOOL, SECURE),
  setToken: (t: string | null) => (t ? SecureStore.setItemAsync(KEY_TOKEN, t, SECURE) : SecureStore.deleteItemAsync(KEY_TOKEN, SECURE)),
  setSchool: (c: string | null) => (c ? SecureStore.setItemAsync(KEY_SCHOOL, c, SECURE) : SecureStore.deleteItemAsync(KEY_SCHOOL, SECURE)),
};

/** Called when the server says the login is no longer valid (401): the app goes back to sign-in. */
let onUnauthorized: () => void = () => {};
export const setUnauthorizedHandler = (fn: () => void) => {
  onUnauthorized = fn;
};

/**
 * Every call to the School ERP API goes through here. It adds the school (X-School-Code, because the app has no
 * school sub-domain like the website) and the login token, and turns error answers into an ApiError.
 * `school` overrides the saved school code (used while checking a code before it is saved).
 */
export async function api<T>(path: string, opts: { method?: string; body?: unknown; school?: string; auth?: boolean } = {}): Promise<T> {
  const [token, saved] = await Promise.all([opts.auth === false ? null : storage.token(), storage.school()]);
  const school = opts.school ?? saved;
  let res: Response;
  try {
    res = await fetch(API_URL + path, {
      method: opts.method ?? (opts.body ? "POST" : "GET"),
      headers: {
        Accept: "application/json",
        ...(opts.body ? { "Content-Type": "application/json" } : {}),
        ...(school ? { "X-School-Code": school } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: opts.body ? JSON.stringify(opts.body) : undefined,
    });
  } catch {
    throw new ApiError(0, "NETWORK", "Cannot reach the school server. Check your internet connection.");
  }
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && token) onUnauthorized();
  if (!res.ok) {
    const first = data.errors ? (Object.values(data.errors)[0] as string[] | undefined)?.[0] : undefined;
    throw new ApiError(res.status, data.code ?? "ERROR", first ?? data.message ?? "Something went wrong", data.errors);
  }
  return data as T;
}

/** A path the API returns ("/api/v1/school/logo?v=1") as a full address. */
export const mediaUrl = (p: string | null | undefined) => (!p ? null : /^https?:/.test(p) ? p : API_ORIGIN + p);
