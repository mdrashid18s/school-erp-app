import Ionicons from "@expo/vector-icons/Ionicons";
import { router } from "expo-router";
import { RefreshControl, ScrollView, StyleSheet, View } from "react-native";
import { Pressable } from "@/components/Tap";
import { Text } from "@/components/Text";
import type { QueryRow } from "@/api/types";
import { Button, Card, Empty, ErrorBox, fmtDate, Loading, Pill } from "@/components/ui";
import { useApi } from "@/hooks/useApi";
import { STATUS, TOPICS } from "@/constants";
import { useAuth } from "@/auth/AuthProvider";
import { useLang } from "@/i18n";
import { C } from "@/theme";

/** Ask the school: the student's questions to the office, newest first, and a button to ask a new one. */
export default function Queries() {
  const { t, hi } = useLang();
  const { me } = useAuth();
  // A parent with several children sees which child each question is about.
  const showChild = me?.kind === "guardian" && (me.children?.length ?? 0) > 1;
  const q = useApi<{ queries: QueryRow[] }>("/my/queries");
  if (q.isLoading) return <Loading />;
  const list = q.data?.queries ?? [];

  return (
    <ScrollView
      style={{ backgroundColor: C.ground }}
      contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 32 }}
      refreshControl={<RefreshControl refreshing={q.isRefetching} onRefresh={() => void q.refetch()} colors={[C.primary]} />}
    >
      <Text style={{ color: C.muted, fontSize: 15 }}>{t("Ask the school office anything — fees, studies, documents. They reply here.", "स्कूल ऑफ़िस से कुछ भी पूछें — फ़ीस, पढ़ाई, दस्तावेज़। जवाब यहीं मिलेगा।")}</Text>
      <Button title={t("Ask a new question", "नया सवाल पूछें")} onPress={() => router.push("/query-new")} />
      {q.errorText && <ErrorBox message={q.errorText} onRetry={q.refetch} />}
      {list.length === 0 && !q.errorText && <Card><Empty text={t("You have not asked anything yet.", "आपने अभी तक कुछ नहीं पूछा है।")} /></Card>}
      {list.map((r) => {
        const st = STATUS[r.status];
        const label = st[hi ? 1 : 0];
        const tone = st[2];
        return (
          <Pressable key={r.id} onPress={() => router.push({ pathname: "/query/[id]", params: { id: r.id } })}>
            <Card>
              <View style={{ flexDirection: "row", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                <Pill text={TOPICS[r.topic]?.[hi ? 1 : 0] ?? r.topic} tone="info" />
                <Pill text={label} tone={tone} />
                <Text style={{ marginLeft: "auto", color: C.muted, fontSize: 12 }}>{fmtDate(r.last_message_at, hi)}</Text>
              </View>
              <Text style={s.subject}>{r.subject}</Text>
              {showChild && r.student ? <Text style={{ color: C.primaryDark, fontSize: 13, fontWeight: "700", marginTop: 2 }}>🎒 {r.student.name}{r.student.class ? ` · ${r.student.class}` : ""}</Text> : null}
              {r.last_message ? (
                <View style={{ flexDirection: "row", gap: 6, marginTop: 4 }}>
                  <Ionicons name={r.last_from_school ? "business-outline" : "person-outline"} size={15} color={C.muted} style={{ marginTop: 2 }} />
                  <Text style={s.last} numberOfLines={2}>{r.last_from_school ? t("School: ", "स्कूल: ") : t("You: ", "आप: ")}{r.last_message}</Text>
                </View>
              ) : null}
            </Card>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  subject: { fontSize: 16, fontWeight: "800", color: C.ink, marginTop: 10 },
  last: { flex: 1, fontSize: 14, color: C.muted, lineHeight: 20 },
});
