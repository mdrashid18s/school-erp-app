import Ionicons from "@expo/vector-icons/Ionicons";
import { useQueryClient } from "@tanstack/react-query";
import { useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import { Screen } from "@/components/Screen";
import { openProtectedFile } from "@/api/files";
import type { Notice } from "@/api/types";
import { useAuth } from "@/auth/AuthProvider";
import { Text } from "@/components/Text";
import { Button, Card, ErrorBox, fmtDate, Loading, Pill } from "@/components/ui";
import { useApi } from "@/hooks/useApi";
import { useLang } from "@/i18n";
import { familyPath, useFamilyChildId } from "@/parent/ChildProvider";
import { C } from "@/theme";

const KIND: Record<string, [string, string]> = {
  fee: ["Fees", "फ़ीस"], holiday: ["Holiday", "छुट्टी"], meeting: ["Meeting", "बैठक"], exam: ["Exam", "परीक्षा"],
  event: ["Event", "कार्यक्रम"], notice: ["Notice", "सूचना"], homework: ["Homework", "गृहकार्य"], result: ["Result", "परिणाम"],
  attendance: ["Attendance", "उपस्थिति"], other: ["General", "सामान्य"],
};

type Detail = Notice & { attachment: { name: string; mime: string; size_bytes: number; url: string } | null };

/**
 * One announcement in full, on its own page (opened with the arrow on the list): the subject, date, who sent it, the
 * whole text and the attached file. Opening it marks it read (for a student; the server decides).
 */
export default function NoticeDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { me } = useAuth();
  const { t, hi } = useLang();
  const child = useFamilyChildId();
  const qc = useQueryClient();
  const q = useApi<{ notice: Detail }>(id ? familyPath(child, `/notices/${id}`) : null);
  const [busy, setBusy] = useState(false);
  const [fileError, setFileError] = useState<string | null>(null);

  // Read now: the list and the dashboard counts refresh.
  useEffect(() => {
    if (!q.data) return;
    void qc.invalidateQueries({ queryKey: [familyPath(child, "/notices/summary")] });
    void qc.invalidateQueries({ queryKey: [me?.kind === "guardian" ? "/parent/home" : "/student/home"] });
  }, [q.data, qc, child, me?.kind]);

  if (q.isLoading) return <Loading />;
  const n = q.data?.notice;

  const openFile = async () => {
    if (!n) return;
    setBusy(true);
    setFileError(null);
    try {
      await openProtectedFile(familyPath(child, `/notices/${n.id}/attachment`)!, n.attachment?.name || `${n.title}.pdf`);
    } catch {
      setFileError(t("Could not open the attachment.", "संलग्न फ़ाइल नहीं खुली।"));
    } finally {
      setBusy(false);
    }
  };

  return (
    // The same header as every section: the blue top bar, then the title and one line.
    <Screen title={t("Announcement", "घोषणा")} sub={t("The full notice from school", "स्कूल की पूरी सूचना")} refreshing={q.isRefetching} onRefresh={() => void q.refetch()}>
      {q.errorText && <ErrorBox message={q.errorText} onRetry={q.refetch} />}
      {n && (
        <Card>
          <View style={s.head}>
            <Pill text={(KIND[n.kind] ?? KIND.notice)[hi ? 1 : 0]} tone={n.priority === "urgent" ? "bad" : "info"} />
            {n.priority === "urgent" && <Pill text={t("Urgent", "ज़रूरी")} tone="bad" />}
            <Text style={s.date}>{fmtDate(n.sent_at, hi)}</Text>
          </View>
          <Text style={s.title}>{n.title}</Text>
          {n.sender?.name ? (
            <View style={s.from}>
              <Ionicons name="person-circle-outline" size={16} color={C.muted} />
              <Text style={s.fromText}>{t("From", "भेजने वाले")}: {n.sender.name}</Text>
            </View>
          ) : null}
          <View style={s.rule} />
          {/* The whole text */}
          <Text style={s.body} selectable>{n.body}</Text>
          {n.attachment && (
            <Button title={busy ? t("Opening…", "खुल रही है…") : `${t("Open attachment", "संलग्न फ़ाइल खोलें")}: ${n.attachment.name}`}
              tone="ghost" busy={busy} onPress={() => void openFile()} style={{ marginTop: 14, minHeight: 46 }} />
          )}
          {fileError && <ErrorBox message={fileError} />}
        </Card>
      )}
    </Screen>
  );
}

const s = StyleSheet.create({
  head: { flexDirection: "row", alignItems: "center", gap: 8, flexWrap: "wrap" },
  date: { marginLeft: "auto", color: C.muted, fontSize: 12.5 },
  title: { fontSize: 19, fontWeight: "800", color: C.ink, marginTop: 12, lineHeight: 26 },
  from: { flexDirection: "row", alignItems: "center", gap: 5, marginTop: 6 },
  fromText: { fontSize: 13, color: C.muted },
  rule: { height: 1, backgroundColor: C.line, marginVertical: 12 },
  body: { fontSize: 15.5, color: C.ink, lineHeight: 24 },
});
