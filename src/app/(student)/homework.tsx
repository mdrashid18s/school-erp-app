import Ionicons from "@expo/vector-icons/Ionicons";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { Pressable } from "@/components/Tap";
import { Text } from "@/components/Text";
import { api, ApiError } from "@/api/client";
import type { Homework } from "@/api/types";
import { useDialog } from "@/components/Dialog";
import { HomeworkPdf } from "@/components/HomeworkPdf";
import { Screen } from "@/components/Screen";
import { Card, Empty, ErrorBox, fmtDate, Loading, Pill } from "@/components/ui";
import { useApi } from "@/hooks/useApi";
import { useLang } from "@/i18n";
import { familyPath, useFamilyChildId } from "@/parent/ChildProvider";
import { C } from "@/theme";

/** Homework: what is still to do first, then what is done; a tick marks it done (or not done) on the server. */
export default function HomeworkScreen() {
  const { t, hi } = useLang();
  // The same list API as the parent's (/family/children/{id}/homework); ticking done and the PDF stay student-only.
  const q = useApi<{ homework: Homework[] }>(familyPath(useFamilyChildId(), "/homework"));
  const qc = useQueryClient();
  const [saving, setSaving] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const confirm = useDialog();

  const toggle = async (h: Homework) => {
    // A PDF homework can be ticked done only after the PDF is uploaded.
    if (!h.done && h.pdf_required && !h.submission) {
      await confirm({
        alert: true,
        title: t("Please upload the PDF", "कृपया PDF अपलोड करें"),
        message: t("This homework needs a PDF. Upload it first, then mark the homework done.", "इस गृहकार्य के लिए PDF चाहिए। पहले PDF अपलोड करें, फिर गृहकार्य पूरा करें।"),
        icon: "document-attach-outline",
        confirmText: t("OK", "ठीक है"),
      });
      return;
    }
    setSaving(h.id);
    setError(null);
    try {
      await api(`/student/homework/${h.id}/done`, { body: { done: !h.done } });
      await Promise.all([q.refetch(), qc.invalidateQueries({ queryKey: ["/student/home"] })]);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : t("Could not save.", "सेव नहीं हुआ।"));
    } finally {
      setSaving(null);
    }
  };

  if (q.isLoading) return <Loading />;
  const list = q.data?.homework ?? [];
  const todo = list.filter((h) => !h.done);
  const done = list.filter((h) => h.done);

  return (
    <Screen title={t("Homework", "गृहकार्य")} sub={`${t("Homework given by the teachers", "शिक्षकों का दिया गृहकार्य")} · ${todo.length} ${t("pending", "बाकी")} · ${done.length} ${t("done", "पूरे")}`} refreshing={q.isRefetching} onRefresh={q.refetch}>
      {q.errorText && <ErrorBox message={q.errorText} onRetry={q.refetch} />}
      {error && <ErrorBox message={error} />}
      {list.length === 0 && !q.errorText && <Card><Empty text={t("No homework right now.", "अभी कोई गृहकार्य नहीं।")} /></Card>}
      {[...todo, ...done].map((h) => (
        <Card key={h.id} style={h.done ? { opacity: 0.75 } : undefined}>
          <View style={{ flexDirection: "row", gap: 12 }}>
            <Pressable
              onPress={() => toggle(h)}
              disabled={saving === h.id}
              hitSlop={8}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: h.done }}
              accessibilityLabel={`${h.title}: ${h.done ? t("mark not done", "अधूरा करें") : t("mark done", "पूरा करें")}`}
              style={[s.check, h.done && { backgroundColor: C.teal, borderColor: C.teal }]}
            >
              {saving === h.id ? <ActivityIndicator size="small" color={h.done ? C.white : C.primary} /> : h.done ? <Ionicons name="checkmark" size={20} color={C.white} /> : null}
            </Pressable>
            <View style={{ flex: 1 }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                <Pill text={h.subject} tone="info" />
                {h.pdf_required && <Pill text={t("PDF needed", "PDF चाहिए")} tone="due" />}
              </View>
              <Text style={[s.title, h.done && { textDecorationLine: "line-through" }]}>{h.title}</Text>
              {h.details ? <Text style={s.details}>{h.details}</Text> : null}
              <Text style={s.meta}>{t("Due", "अंतिम तिथि")} {fmtDate(h.due_on, hi)}{h.teacher ? ` · ${h.teacher}` : ""}</Text>
              {h.remark ? (
                <View style={s.remark}>
                  <Text style={{ fontWeight: "700", color: C.primaryDark, fontSize: 13 }}>{t("Teacher's remark", "शिक्षक की टिप्पणी")}</Text>
                  <Text style={{ color: C.ink, fontSize: 14, marginTop: 2 }}>{h.remark}</Text>
                </View>
              ) : null}
              {h.pdf_required && <HomeworkPdf h={h} onChanged={() => void q.refetch()} />}
            </View>
          </View>
        </Card>
      ))}
    </Screen>
  );
}

const s = StyleSheet.create({
  check: { width: 30, height: 30, borderRadius: 8, borderWidth: 2, borderColor: C.edge, alignItems: "center", justifyContent: "center", marginTop: 2 },
  title: { fontSize: 16, fontWeight: "700", color: C.ink, marginTop: 8 },
  details: { fontSize: 14, color: C.ink, opacity: 0.8, marginTop: 4, lineHeight: 20 },
  meta: { fontSize: 13, color: C.muted, marginTop: 6 },
  remark: { backgroundColor: C.primaryXlight, borderRadius: 10, padding: 10, marginTop: 10 },
});
