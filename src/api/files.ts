import * as FS from "expo-file-system/legacy";
import * as Sharing from "expo-sharing";
import { API_URL } from "../config";
import { ApiError, storage } from "./client";

async function headers() {
  const [token, school] = await Promise.all([storage.token(), storage.school()]);
  return { Accept: "application/json", ...(school ? { "X-School-Code": school } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}) };
}

/**
 * Uploads one file from the phone as multipart form data (field "file") with the school and login headers. Used for the
 * homework PDF. Expo's own uploader is used because fetch on this Expo version cannot send a phone file by its address.
 */
export async function uploadFile<T>(path: string, file: { uri: string; name: string; mimeType?: string | null }): Promise<T> {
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
  try {
    res = await FS.uploadAsync(API_URL + path, local, {
      httpMethod: "POST",
      uploadType: FS.FileSystemUploadType.MULTIPART,
      fieldName: "file",
      mimeType: file.mimeType ?? "application/pdf",
      headers: await headers(),
    });
  } catch (e) {
    throw new ApiError(0, "NETWORK", `Upload failed: ${e instanceof Error ? e.message : String(e)}`);
  } finally {
    void FS.deleteAsync(local, { idempotent: true }).catch(() => {});
  }
  let data: { code?: string; message?: string; errors?: Record<string, string[]> } = {};
  try {
    data = JSON.parse(res.body || "{}");
  } catch {}
  if (res.status < 200 || res.status >= 300) {
    const first = data.errors ? Object.values(data.errors)[0]?.[0] : undefined;
    throw new ApiError(res.status, data.code ?? "ERROR", first ?? data.message ?? `Upload failed (${res.status})`);
  }
  return data as T;
}

/** Downloads a protected file (login + school headers) into the app's cache and opens the share / open-with sheet. */
export async function openProtectedFile(path: string, fileName: string) {
  const safe = fileName.replace(/[^\w.\- ]+/g, "_").replace(/\s+/g, "-") || "file.pdf";
  const target = `${FS.cacheDirectory}${safe.endsWith(".pdf") ? safe : `${safe}.pdf`}`;
  const r = await FS.downloadAsync(API_URL + path, target, { headers: { ...(await headers()), Accept: "application/pdf,*/*" } });
  if (r.status < 200 || r.status >= 300) throw new ApiError(r.status, "DOWNLOAD", `Could not download the file (${r.status}).`);
  if (await Sharing.isAvailableAsync()) await Sharing.shareAsync(r.uri, { mimeType: "application/pdf", UTI: "com.adobe.pdf", dialogTitle: fileName });
}
