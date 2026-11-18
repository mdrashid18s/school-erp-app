/**
 * Where the School ERP backend (the Laravel api/ of the school-erp project) runs.
 * Set EXPO_PUBLIC_API_URL in .env, e.g. http://192.168.1.5:8001/api/v1 (your PC's Wi-Fi IP, not "localhost":
 * on the phone, localhost is the phone itself).
 *
 * Only the address goes in here: never a key, password or school list. Everything in EXPO_PUBLIC_* ends up inside
 * the app file, readable by anyone who has it.
 */
export const API_URL = (process.env.EXPO_PUBLIC_API_URL ?? "http://10.0.2.2:8001/api/v1").replace(/\/+$/, "");

// A release build (what students install) must talk to the server over HTTPS, so passwords and tokens are encrypted
// on the way. Plain http is allowed only while developing (Expo Go / dev builds), where the server is on the PC.
if (!__DEV__ && !API_URL.startsWith("https://")) {
  throw new Error("EXPO_PUBLIC_API_URL must be an https:// address in a release build.");
}

/**
 * The public half of the server's signing key (php artisan app-channel:keygen). It is public on purpose: it lets the
 * app check that the encrypted channel's handshake really comes from our server. Required in release builds.
 */
export const API_SIGNING_KEY = process.env.EXPO_PUBLIC_API_SIGNING_KEY ?? "";

/** The server part of API_URL, for files the API returns as paths ("/api/v1/school/logo"). */
export const API_ORIGIN = API_URL.replace(/\/api\/v1$/, "");
