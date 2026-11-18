import * as FS from "expo-file-system/legacy";
import * as Sharing from "expo-sharing";
import { API_URL } from "../config";
import { ApiError, storage } from "./client";
import { newSession, openResponse, sealRequest } from "./secure";

/** School and the sealed login (the token is never in a plain header), for one request. */
async function sealedHeaders(method: string, url: string) {
  const [token, school] = await Promise.all([storage.token(), storage.school()]);
  const sealed = await sealRequest(method, url, token);
  return { nonce: sealed.nonce, headers: { Accept: "application/json", ...(school ? { "X-School-Code": school } : {}), ...sealed.headers } };
}

const startAgain = (code: unknown) => code === "ENC_SESSION" || code === "ENC_STALE";

/**
 * Uploads one file from the phone as multipart form data (field "file"). Used for the homework PDF. Expo's own uploader
 * is used because fetch on this Expo version cannot send a phone file by its address. The login travels sealed; the
 * answer comes back sealed.
 */
export async function uploadFile<T>(path: string, file: { uri: string; name: string; mimeType?: string | null }, retried = false): Promise<T> {
  let res: FS.FileSystemUploadResult;
  let local: string | null = null;
  try {
    // The picked file (often a content:// address, or a folder the app may not read in Expo Go) is first copied into the
    // app's own cache through base64, which always works, and uploaded from there.
    const data = await FS.readAsStringAsync(file.uri, { encoding: FS.EncodingType.Base64 });
    local = `${FS.cacheDirectory}upload-${Date.now()}.pdf`;
    await FS.writeAsStringAsync(local, data, { encoding: FS.EncodingType.Base64 });
  } catch (e) {
    throw new ApiError(0, "READ", `Could not read the PDF: ${e instanceof Error ? e.message : String(e)}`);
  }
  const url = API_URL + path;
  let nonce: string;
  try {
    const sealed = await sealedHeaders("POST", url);
    nonce = sealed.nonce;
    res = await FS.uploadAsync(url, local, {
      httpMethod: "POST",
      uploadType: FS.FileSystemUploadType.MULTIPART,
      fieldName: "file",
      mimeType: file.mimeType ?? "application/pdf",
      headers: sealed.headers,
    });
  } catch (e) {
    throw new ApiError(0, "NETWORK", `Upload failed: ${e instanceof Error ? e.message : String(e)}`);
  } finally {
    void FS.deleteAsync(local, { idempotent: true }).catch(() => {});
  }
  let raw: { code?: string } = {};
  try {
    raw = JSON.parse(res.body || "{}");
  } catch {}
  if (!retried && startAgain(raw.code)) {
    await newSession().catch(() => {});
    return uploadFile<T>(path, file, true);
  }
  let data: { code?: string; message?: string; errors?: Record<string, string[]> } = {};
  try {
    data = await openResponse(raw, nonce);
  } catch {
    throw new ApiError(res.status, "ENC_BAD", "The answer from the server could not be read.");
  }
  if (res.status < 200 || res.status >= 300) {
    const first = data.errors ? Object.values(data.errors)[0]?.[0] : undefined;
    throw new ApiError(res.status, data.code ?? "ERROR", first ?? data.message ?? `Upload failed (${res.status})`);
  }
  return data as T;
}

/** Downloads a protected file (sealed login + school) into the app's cache and opens the share / open-with sheet. */
export async function openProtectedFile(path: string, fileName: string, retried = false): Promise<void> {
  const safe = fileName.replace(/[^\w.\- ]+/g, "_").replace(/\s+/g, "-") || "file.pdf";
  const target = `${FS.cacheDirectory}${safe.endsWith(".pdf") ? safe : `${safe}.pdf`}`;
  const url = API_URL + path;
  const sealed = await sealedHeaders("GET", url);
  const r = await FS.downloadAsync(url, target, { headers: { ...sealed.headers, Accept: "application/pdf,*/*" } });
  if (r.status === 401 || r.status === 400) {
    // The secure session may have ended: one fresh handshake and one more try.
    const body = await FS.readAsStringAsync(r.uri).catch(() => "");
    let code: unknown;
    try {
      code = JSON.parse(body).code;
    } catch {}
    if (!retried && startAgain(code)) {
      await newSession().catch(() => {});
      return openProtectedFile(path, fileName, true);
    }
  }
  if (r.status < 200 || r.status >= 300) throw new ApiError(r.status, "DOWNLOAD", `Could not download the file (${r.status}).`);
  if (await Sharing.isAvailableAsync()) await Sharing.shareAsync(r.uri, { mimeType: "application/pdf", UTI: "com.adobe.pdf", dialogTitle: fileName });
}
