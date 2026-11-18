import Ionicons from "@expo/vector-icons/Ionicons";
import * as DocumentPicker from "expo-document-picker";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Pressable } from "@/components/Tap";
import { api, ApiError } from "../api/client";
import { openProtectedFile, uploadFile } from "../api/files";
import type { Homework } from "../api/types";
import { dateLocale, useLang } from "../i18n";
import { C } from "../theme";
import { useDialog } from "./Dialog";
import { Text } from "./Text";
import { Button } from "./ui";

const MAX_BYTES = 1024 * 1024; // the server takes up to 1 MB (HomeworkSubmissionController::MAX_KB)
const kb = (n: number) => (n >= 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);

/**
 * When the teacher asks for a PDF: upload one, open what was handed in, change it for another or remove it — the same as
 * the website's homework card.
 */
export function HomeworkPdf({ h, onChanged }: { h: Homework; onChanged: () => void }) {
  const { t, hi } = useLang();
  const confirm = useDialog();
  const [busy, setBusy] = useState<"up" | "open" | "del" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  const pick = async () => {
    setError(null);
    setDone(null);
    const r = await DocumentPicker.getDocumentAsync({ type: "application/pdf", copyToCacheDirectory: false, multiple: false });
    if (r.canceled || !r.assets?.[0]) return;
    const a = r.assets[0];
    if (a.size && a.size > MAX_BYTES) return setError(t(`This PDF is ${kb(a.size)}. The most you can upload is 1 MB.`, `यह PDF ${kb(a.size)} की है। अधिकतम 1 MB अपलोड कर सकते हैं।`));
    if (a.mimeType && a.mimeType !== "application/pdf") return setError(t("Only PDF files can be uploaded.", "केवल PDF फ़ाइल अपलोड हो सकती है।"));
    setBusy("up");
    try {
      await uploadFile(`/student/homework/${h.id}/file`, { uri: a.uri, name: a.name || "homework.pdf", mimeType: "application/pdf" });
      setDone(h.submission ? t("PDF changed.", "PDF बदल दी गई।") : t("PDF uploaded.", "PDF अपलोड हो गई।"));
      onChanged();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : t("Upload failed.", "अपलोड नहीं हुआ।"));
    } finally {
      setBusy(null);
    }
  };

  const open = async () => {
    setError(null);
    setBusy("open");
    try {
      await openProtectedFile(`/student/homework/${h.id}/file`, h.submission?.name ?? "homework.pdf");
    } catch (e) {
      setError(e instanceof ApiError ? e.message : t("Could not open the file.", "फ़ाइल नहीं खुली।"));
    } finally {
      setBusy(null);
    }
  };

  const remove = async () => {
    const ok = await confirm({
      title: t("Remove this PDF?", "यह PDF हटाएँ?"),
      message: t("Your teacher will no longer see it. You can upload again.", "आपके शिक्षक इसे नहीं देख पाएँगे। आप दोबारा अपलोड कर सकते हैं।"),
      confirmText: t("Remove", "हटाएँ"),
      tone: "danger",
      icon: "trash-outline",
    });
    if (!ok) return;
    setBusy("del");
    setDone(null);
    try {
      await api(`/student/homework/${h.id}/file`, { method: "DELETE" });
      onChanged();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : t("Could not remove the file.", "फ़ाइल नहीं हटी।"));
    } finally {
      setBusy(null);
    }
  };

  return (
    <View style={s.box}>
      <Text style={s.head}>{t("Your PDF", "आपकी PDF")}</Text>
      {h.submission ? (
        <Pressable onPress={open} disabled={!!busy} style={s.file} accessibilityLabel={`${t("Open", "खोलें")} ${h.submission.name}`}>
          <Ionicons name="document-text" size={26} color={C.red} />
          <View style={{ flex: 1 }}>
            <Text style={s.fileName} numberOfLines={1}>{h.submission.name}</Text>
            <Text style={s.fileMeta}>
              {kb(h.submission.size_bytes)} · {t("handed in", "जमा")} {new Date(h.submission.submitted_at).toLocaleDateString(dateLocale(hi), { day: "2-digit", month: "short" })}
            </Text>
          </View>
          <Text style={{ color: C.primary, fontWeight: "700" }}>{busy === "open" ? t("Opening…", "खुल रही है…") : t("Open", "खोलें")}</Text>
        </Pressable>
      ) : (
        <Text style={s.fileMeta}>{t("Your teacher asked for this homework as a PDF (up to 1 MB).", "शिक्षक ने यह गृहकार्य PDF में माँगा है (1 MB तक)।")}</Text>
      )}
      {done ? <Text style={s.ok}>✓ {done}</Text> : null}
      {error ? <Text style={s.error}>⚠ {error}</Text> : null}
      <View style={{ flexDirection: "row", gap: 8, marginTop: 10 }}>
        <Button
          title={busy === "up" ? t("Uploading…", "अपलोड हो रही है…") : h.submission ? t("Change PDF", "PDF बदलें") : t("Upload PDF", "PDF अपलोड करें")}
          onPress={pick}
          busy={busy === "up"}
          disabled={!!busy && busy !== "up"}
          style={{ flex: 1, minHeight: 44 }}
        />
        {h.submission && <Button title={t("Remove", "हटाएँ")} tone="ghost" onPress={() => void remove()} busy={busy === "del"} disabled={!!busy && busy !== "del"} style={{ minHeight: 44 }} />}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  box: { marginTop: 12, backgroundColor: C.wash, borderRadius: 12, padding: 12, borderWidth: 1, borderColor: C.line },
  head: { fontSize: 13, fontWeight: "700", color: C.muted, textTransform: "uppercase", letterSpacing: 0.6, marginBottom: 8 },
  file: { flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: C.white, borderRadius: 10, padding: 10, borderWidth: 1, borderColor: C.line },
  fileName: { fontSize: 14.5, fontWeight: "700", color: C.ink },
  fileMeta: { fontSize: 13, color: C.muted, marginTop: 2 },
  ok: { color: C.teal, fontWeight: "600", marginTop: 8 },
  error: { color: C.red, fontWeight: "600", marginTop: 8 },
});
