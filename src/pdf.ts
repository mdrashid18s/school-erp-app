import AsyncStorage from "@react-native-async-storage/async-storage";
import * as FS from "expo-file-system/legacy";
import * as IntentLauncher from "expo-intent-launcher";
import * as Notifications from "expo-notifications";
import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import { Platform } from "react-native";
import { mediaUrl, storage } from "./api/client";

/** Escapes text for the PDF's HTML, so names and remarks can never change the page. */
export const esc = (s: unknown) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/** "Report card Half-yearly Aarav" → "Report-card-Half-yearly-Aarav.pdf" */
export const pdfName = (base: string) => `${base}`.replace(/[^\w\-]+/g, "-").replace(/-+/g, "-").replace(/^-|-$/g, "") + ".pdf";

/**
 * One PDF page. `width` and `height` are in points (1/72 inch). `height` is a close guess of how tall the content is:
 * the saved PDF is made exactly that tall (grown a little if it spills over), so there is no empty space under it.
 * `paper` is used only for the phone's print screen, which prints on real paper.
 */
export type Page = { width: number; height: number; paper: "A4" | "A5"; css: string; body: string };

const pageHtml = (p: Page, height: number | null) => `<!doctype html><html><head><meta charset="utf-8"><style>
  @page { size: ${height ? `${p.width}pt ${height}pt` : p.paper}; margin: 0; }
  html, body { margin: 0; padding: 0; }
  body { font-family: -apple-system, Roboto, "Segoe UI", "Noto Sans Devanagari", Arial, sans-serif; color: #1a1f2e; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  img.logo { object-fit: contain; display: block; }
  ${p.css}
</style></head><body>${p.body}</body></html>`;

/** Points added each time the content did not fit on one page. */
const GROW = 18;

/**
 * Makes a PDF from the page and writes it into the app's own cache folder under a proper name. The printer's own file sits in a
 * folder the app may not read (Expo Go), so the PDF is taken as base64 straight from the printer instead.
 */
async function makePdf(page: Page, name: string): Promise<{ uri: string; base64: string }> {
  let height = Math.ceil(page.height);
  let r: Awaited<ReturnType<typeof Print.printToFileAsync>> | null = null;
  for (let i = 0; i < 25; i++) {
    r = await Print.printToFileAsync({ html: pageHtml(page, height), width: page.width, height, base64: true });
    if (!r.numberOfPages || r.numberOfPages <= 1) break;
    height += GROW;
  }
  if (!r?.base64) throw new Error("The PDF could not be made.");
  const uri = `${FS.cacheDirectory}${name}`;
  await FS.writeAsStringAsync(uri, r.base64, { encoding: FS.EncodingType.Base64 });
  return { uri, base64: r.base64 };
}

const logos = new Map<string, string | null>();

/**
 * The school's logo as a data address the PDF can carry inside itself. The logo needs the school's code with the request,
 * which the printer cannot send, so the app downloads it first. Null when the school has no logo or it cannot be fetched.
 */
export async function logoData(path: string | null | undefined): Promise<string | null> {
  const url = mediaUrl(path);
  if (!url) return null;
  const code = await storage.school();
  const key = `${code}|${url}`;
  if (logos.has(key)) return logos.get(key)!;
  let data: string | null = null;
  try {
    const file = `${FS.cacheDirectory}school-logo-${Date.now()}`;
    const res = await FS.downloadAsync(url, file, { headers: code ? { "X-School-Code": code } : {} });
    if (res.status >= 200 && res.status < 300) {
      const type = (res.mimeType || res.headers["Content-Type"] || res.headers["content-type"] || "image/png").split(";")[0];
      const b64 = await FS.readAsStringAsync(file, { encoding: FS.EncodingType.Base64 });
      if (b64 && type.startsWith("image/")) data = `data:${type};base64,${b64}`;
    }
    await FS.deleteAsync(file, { idempotent: true });
  } catch {
    data = null; // no logo is better than no PDF
  }
  if (data) logos.set(key, data);
  return data;
}

const FOLDER_KEY = "pdf_folder_uri";
const SAF = FS.StorageAccessFramework;

async function writeInto(folderUri: string, name: string, data: string) {
  const target = await SAF.createFileAsync(folderUri, name.replace(/\.pdf$/, ""), "application/pdf");
  await FS.writeAsStringAsync(target, data, { encoding: FS.EncodingType.Base64 });
  return target;
}

/**
 * The "PDF downloaded" notification, like a browser's: tapping it opens the file (see usePushSetup, screen "pdf").
 * A local notification, so it works in Expo Go as well. Never throws: the file is saved either way.
 */
async function notifySaved(name: string, uri: string, hi: boolean) {
  try {
    await Notifications.setNotificationChannelAsync("downloads", {
      name: hi ? "डाउनलोड" : "Downloads",
      // eslint-disable-next-line import/namespace -- exported by expo-notifications (re-exported types file); TypeScript checks it
      importance: Notifications.AndroidImportance.DEFAULT,
      lightColor: "#0b68b0",
    });
    let { status } = await Notifications.getPermissionsAsync();
    if (status !== "granted") status = (await Notifications.requestPermissionsAsync()).status;
    if (status !== "granted") return;
    await Notifications.scheduleNotificationAsync({
      content: {
        title: hi ? "PDF डाउनलोड हो गई" : "PDF downloaded",
        body: hi ? `${name} · खोलने के लिए छुएँ` : `${name} · Tap to open`,
        data: { screen: "pdf", uri },
      },
      trigger: { channelId: "downloads" },
    });
  } catch (e) {
    if (__DEV__) console.warn("pdf notification", e);
  }
}

/** Opens a saved PDF in the phone's PDF viewer (tapping the "PDF downloaded" notification). */
export async function openSavedPdf(uri: string) {
  if (Platform.OS !== "android") return;
  await IntentLauncher.startActivityAsync("android.intent.action.VIEW", { data: uri, type: "application/pdf", flags: 1 /* read permission */ });
}

/**
 * "Download": saves the PDF into a folder on the phone. Android asks once for the folder (choose Downloads) and remembers it;
 * iPhone has no folder picker, so it opens the share sheet where "Save to Files" is.
 * Returns the saved name ("" when the share sheet was used, null when the person cancelled).
 */
export async function savePdf(page: Page, name: string, hi = false): Promise<string | null> {
  const pdf = await makePdf(page, name);
  if (Platform.OS !== "android") {
    await Sharing.shareAsync(pdf.uri, { mimeType: "application/pdf", UTI: "com.adobe.pdf", dialogTitle: name });
    return "";
  }
  const remembered = await AsyncStorage.getItem(FOLDER_KEY);
  if (remembered) {
    try {
      const uri = await writeInto(remembered, name, pdf.base64);
      void notifySaved(name, uri, hi);
      return name;
    } catch {
      await AsyncStorage.removeItem(FOLDER_KEY); // the folder was removed or permission taken back: ask again
    }
  }
  const perm = await SAF.requestDirectoryPermissionsAsync(SAF.getUriForDirectoryInRoot("Download"));
  if (!perm.granted) return null;
  await AsyncStorage.setItem(FOLDER_KEY, perm.directoryUri);
  const uri = await writeInto(perm.directoryUri, name, pdf.base64);
  void notifySaved(name, uri, hi);
  return name;
}

/** "Share": the PDF to WhatsApp, Drive, email… */
export async function sharePdf(page: Page, name: string) {
  if (!(await Sharing.isAvailableAsync())) throw new Error("Sharing is not available on this phone.");
  const pdf = await makePdf(page, name);
  await Sharing.shareAsync(pdf.uri, { mimeType: "application/pdf", UTI: "com.adobe.pdf", dialogTitle: name });
}

/** "Print": the phone's print screen (on real A4/A5 paper), which also has "Save as PDF". */
export async function printPdf(page: Page) {
  await Print.printAsync({ html: pageHtml(page, null) });
}
