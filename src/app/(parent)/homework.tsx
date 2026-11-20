import Ionicons from "@expo/vector-icons/Ionicons";
import { StyleSheet, View } from "react-native";
import type { Homework } from "@/api/types";
import { Screen } from "@/components/Screen";
import { Text } from "@/components/Text";
import { Card, Empty, ErrorBox, fmtDate, Loading, Pill } from "@/components/ui";
import { useApi } from "@/hooks/useApi";
import { useLang } from "@/i18n";
import { familyPath, useChild } from "@/parent/ChildProvider";
import { C } from "@/theme";

/**
 * The current child's homework (the website's parent Homework tab), read-only: what was given, whether the child has
 * ticked it done, whether the PDF was handed in, and the teacher's remark. Pending work first.
 */
export default function ParentHomework() {
  const { t, hi } = useLang();
  const { current } = useChild();
  const q = useApi<{ homework: Homework[] }>(familyPath(current?.id ?? null, "/homework"));

  if (q.isLoading) return <Loading />;
  const list = q.data?.homework ?? [];
  const todo = list.filter((h) => !h.done);
  const done = list.filter((h) => h.done);

  return (
    <Screen
      title={t("Homework", "गृहकार्य")}
      // What the page is for, with the counts (the child is named in the top bar).
      sub={`${t("Homework given by the teachers", "शिक्षकों का दिया गृहकार्य")} · ${todo.length} ${t("pending", "बाकी")} · ${done.length} ${t("done", "पूरे")}`}
      refreshing={q.isRefetching}
      onRefresh={q.refetch}
    >
      {q.errorText && <ErrorBox message={q.errorText} onRetry={q.refetch} />}
      {list.length === 0 && !q.errorText && <Card><Empty text={t("No homework right now.", "अभी कोई गृहकार्य नहीं।")} /></Card>}
      {[...todo, ...done].map((h) => (
        <Card key={h.id} style={[s.card, { borderLeftColor: h.done ? "#10b981" : C.amber }]}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
            <Pill text={h.subject} tone="info" />
            {h.pdf_required && <Pill text={t("PDF to hand in", "PDF जमा करनी है")} tone="plain" />}
            <Text style={s.given}>{t("Given", "दिया")} {fmtDate(h.created_at, hi)}</Text>
          </View>
          <Text style={s.title}>{h.title}</Text>
          {h.details && h.details !== h.title ? <Text style={s.details}>{h.details}</Text> : null}

          <View style={s.statusRow}>
            {h.done ? (
              <View style={[s.status, { backgroundColor: "#e3f6ee" }]}>
                <Ionicons name="checkmark-circle" size={15} color="#059669" />
                <Text style={[s.statusText, { color: "#047857" }]}>{t("Completed", "पूरा किया")}</Text>
              </View>
            ) : (
              <View style={[s.status, { backgroundColor: C.sand }]}>
                <Ionicons name="hourglass-outline" size={14} color={C.sandInk} />
                <Text style={[s.statusText, { color: C.sandInk }]}>{t("Pending", "बाकी है")}</Text>
              </View>
            )}
            {h.pdf_required && (
              h.submission ? (
                <View style={[s.status, { backgroundColor: "#e3f6ee" }]}>
                  <Ionicons name="document-text" size={14} color="#059669" />
                  <Text style={[s.statusText, { color: "#047857" }]}>{t("PDF handed in", "PDF जमा हुई")} {fmtDate(h.submission.submitted_at, hi)}</Text>
                </View>
              ) : (
                <View style={[s.status, { backgroundColor: "#fdecec" }]}>
                  <Ionicons name="document-outline" size={14} color={C.red} />
                  <Text style={[s.statusText, { color: C.red }]}>{t("PDF not handed in", "PDF जमा नहीं हुई")}</Text>
                </View>
              )
            )}
          </View>

          <Text style={s.meta}>
            {h.due_on ? `${t("Due", "अंतिम तिथि")} ${fmtDate(h.due_on, hi)}` : ""}{h.teacher ? ` · ${t("by", "द्वारा")} ${h.teacher}` : ""}
          </Text>
          {h.remark ? (
            <View style={s.remark}>
              <Text style={{ fontWeight: "700", color: C.primaryDark, fontSize: 13 }}>{t("Teacher's remark", "शिक्षक की टिप्पणी")}</Text>
              <Text style={{ color: C.ink, fontSize: 14, marginTop: 2 }}>{h.remark}</Text>
            </View>
          ) : null}
        </Card>
      ))}
    </Screen>
  );
}

const s = StyleSheet.create({
  card: { borderLeftWidth: 4 },
  given: { marginLeft: "auto", fontSize: 12, color: C.muted },
  title: { fontSize: 16, fontWeight: "700", color: C.ink, marginTop: 8 },
  details: { fontSize: 14, color: C.ink, opacity: 0.8, marginTop: 4, lineHeight: 20 },
  statusRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 10 },
  status: { flexDirection: "row", alignItems: "center", gap: 5, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
  statusText: { fontSize: 12.5, fontWeight: "700" },
  meta: { fontSize: 13, color: C.muted, marginTop: 8 },
  remark: { backgroundColor: C.primaryXlight, borderRadius: 10, padding: 10, marginTop: 10 },
});
