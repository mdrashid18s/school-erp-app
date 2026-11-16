import AsyncStorage from "@react-native-async-storage/async-storage";
import * as FS from "expo-file-system/legacy";
import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import { Platform } from "react-native";

/** Escapes text for the PDF's HTML, so names and remarks can never change the page. */
export const esc = (s: unknown) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/** "Report card Half-yearly Aarav" → "Report-card-Half-yearly-Aarav.pdf" */
export const pdfName = (base: string) => `${base}`.replace(/[^\w\-]+/g, "-").replace(/-+/g, "-").replace(/^-|-$/g, "") + ".pdf";

/**
 * Makes a PDF from HTML and writes it into the app's own cache folder under a proper name. The printer's own file sits in a
 * folder the app may not read (Expo Go), so the PDF is taken as base64 straight from the printer instead.
 */
async function makePdf(html: string, name: string): Promise<{ uri: string; base64: string }> {
  const r = await Print.printToFileAsync({ html, base64: true });
  if (!r.base64) throw new Error("The PDF could not be made.");
  const uri = `${FS.cacheDirectory}${name}`;
  await FS.writeAsStringAsync(uri, r.base64, { encoding: FS.EncodingType.Base64 });
  return { uri, base64: r.base64 };
}

const FOLDER_KEY = "pdf_folder_uri";
const SAF = FS.StorageAccessFramework;

async function writeInto(folderUri: string, name: string, data: string) {
  const target = await SAF.createFileAsync(folderUri, name.replace(/\.pdf$/, ""), "application/pdf");
  await FS.writeAsStringAsync(target, data, { encoding: FS.EncodingType.Base64 });
}

/**
 * "Download": saves the PDF into a folder on the phone. Android asks once for the folder (choose Downloads) and remembers it;
 * iPhone has no folder picker, so it opens the share sheet where "Save to Files" is.
 * Returns the saved name ("" when the share sheet was used, null when the person cancelled).
 */
export async function savePdf(html: string, name: string): Promise<string | null> {
  const pdf = await makePdf(html, name);
  if (Platform.OS !== "android") {
    await Sharing.shareAsync(pdf.uri, { mimeType: "application/pdf", UTI: "com.adobe.pdf", dialogTitle: name });
    return "";
  }
  const remembered = await AsyncStorage.getItem(FOLDER_KEY);
  if (remembered) {
    try {
      await writeInto(remembered, name, pdf.base64);
      return name;
    } catch {
      await AsyncStorage.removeItem(FOLDER_KEY); // the folder was removed or permission taken back: ask again
    }
  }
  const perm = await SAF.requestDirectoryPermissionsAsync(SAF.getUriForDirectoryInRoot("Download"));
  if (!perm.granted) return null;
  await AsyncStorage.setItem(FOLDER_KEY, perm.directoryUri);
  await writeInto(perm.directoryUri, name, pdf.base64);
  return name;
}

/** "Share": the PDF to WhatsApp, Drive, email… */
export async function sharePdf(html: string, name: string) {
  if (!(await Sharing.isAvailableAsync())) throw new Error("Sharing is not available on this phone.");
  const pdf = await makePdf(html, name);
  await Sharing.shareAsync(pdf.uri, { mimeType: "application/pdf", UTI: "com.adobe.pdf", dialogTitle: name });
}

/** "Print": the phone's print screen, which also has "Save as PDF". */
export async function printPdf(html: string) {
  await Print.printAsync({ html });
}
