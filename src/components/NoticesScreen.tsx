import Ionicons from "@expo/vector-icons/Ionicons";
import { router } from "expo-router";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Pressable } from "@/components/Tap";
import { Screen } from "@/components/Screen";
import { Text } from "@/components/Text";
import type { Notice, NoticeSummary } from "@/api/types";
import { Card, Empty, ErrorBox, fmtDate, Loading, Pill } from "@/components/ui";
import { useApi } from "@/hooks/useApi";
import { useLang } from "@/i18n";
import { useAuth } from "@/auth/AuthProvider";
import { noticeHref } from "@/nav";
import { familyPath, useFamilyChildId } from "@/parent/ChildProvider";
import { C } from "@/theme";

const KIND: Record<string, [string, string]> = {
  fee: ["Fees", "फ़ीस"], holiday: ["Holiday", "छुट्टी"], meeting: ["Meeting", "बैठक"], exam: ["Exam", "परीक्षा"],
  event: ["Event", "कार्यक्रम"], notice: ["Notice", "सूचना"], homework: ["Homework", "गृहकार्य"],
};

/**
 * Announcements, like the website: "Your announcements" (sent by name) and "Announcements" (class / school).
 * One screen and one API for a student and a parent: /family/children/{id}/notices… (the student's own id, or the
 * parent's current child). Opening one marks it seen for whoever opens it (the server decides).
 */
export default function Notices() {
  const { t, hi } = useLang();
  const { me } = useAuth();
  const child = useFamilyChildId();
  const q = useApi<NoticeSummary>(familyPath(child, "/notices/summary"));
  const [tab, setTab] = useState<"personal" | "general">("personal");
  if (q.isLoading) return <Loading />;
  const d = q.data;
  const list: Notice[] = d ? d[tab].latest : [];

  return (
    // The same header as every section: the blue top bar, then the page title and a line (the child is in the top bar).
    <Screen
      title={t("Announcements", "घोषणाएँ")}
      sub={t("Notices and messages from school", "स्कूल की सूचनाएँ और संदेश")}
      refreshing={q.isRefetching}
      onRefresh={() => void q.refetch()}
    >
      {q.errorText && <ErrorBox message={q.errorText} onRetry={q.refetch} />}
      <View style={s.tabs}>
        {(["personal", "general"] as const).map((k) => {
          const on = tab === k;
          const unread = d?.[k].unread ?? 0;
          return (
            <Pressable key={k} onPress={() => setTab(k)} style={[s.tab, on && s.tabOn]} accessibilityRole="tab" accessibilityState={{ selected: on }}>
              <Text style={{ fontWeight: "800", color: on ? C.white : C.primaryDark }}>{k === "personal" ? t("Your announcements", "आपकी घोषणाएँ") : t("Announcements", "घोषणाएँ")}</Text>
              {unread > 0 && <View style={s.badge}><Text style={{ color: C.white, fontSize: 11, fontWeight: "800" }}>{unread}</Text></View>}
            </Pressable>
          );
        })}
      </View>

      {list.length === 0 && <Card><Empty text={t("Nothing here yet.", "अभी यहाँ कुछ नहीं है।")} /></Card>}
      {/* Each notice short (title and two lines) with an arrow; the arrow (or the card) opens it in full on its own page */}
      {/* One list, no card per notice: a thin line between two notices */}
      {list.length > 0 && (
      <View style={s.list}>
      {list.map((n, i) => (
        <Pressable key={n.id} onPress={() => router.push(noticeHref(me?.kind, n.id))} accessibilityRole="button"
          accessibilityLabel={`${t("Open", "खोलें")}: ${n.title}`}>
          {({ pressed }) => (
            <View style={[s.row, i > 0 && s.sep, pressed && { backgroundColor: C.wash }]}>
              <View style={{ flex: 1, minWidth: 0 }}>
                <View style={{ flexDirection: "row", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                  <Pill text={(KIND[n.kind] ?? KIND.notice)[hi ? 1 : 0]} tone={n.priority === "urgent" ? "bad" : "info"} />
                  {!n.is_read && <Pill text={t("New", "नई")} tone="due" />}
                  {n.has_attachment && <Ionicons name="attach" size={16} color={C.muted} />}
                  <Text style={{ marginLeft: "auto", color: C.muted, fontSize: 12 }}>{fmtDate(n.sent_at, hi)}</Text>
                </View>
                {/* An unread notice: an orange dot as part of the title's line, so it always sits level with the words */}
                <Text style={s.title} numberOfLines={2}>
                  {!n.is_read ? <Text style={s.dot}>{"●  "}</Text> : null}
                  {n.title}
                </Text>
                <Text style={s.body} numberOfLines={2}>{n.body}</Text>
                {n.sender?.name ? <Text style={s.from} numberOfLines={1}>{t("From", "भेजने वाले:")} {n.sender.name}</Text> : null}
              </View>
              <View style={s.arrow}>
                <Ionicons name="chevron-forward" size={20} color={C.primary} />
              </View>
            </View>
          )}
        </Pressable>
      ))}
      </View>
      )}
      <Text style={{ textAlign: "center", color: C.muted, fontSize: 12 }}>{t("Showing the latest announcements. Press the arrow to read one in full.", "नवीनतम घोषणाएँ दिख रही हैं। पूरा पढ़ने के लिए तीर दबाएँ।")}</Text>
    </Screen>
  );
}

const s = StyleSheet.create({
  // The two parts in the theme's blue: the open one filled blue, the other light blue.
  tabs: { flexDirection: "row", gap: 6, backgroundColor: C.primaryXlight, borderRadius: 16, padding: 5 },
  tab: { flex: 1, minHeight: 46, borderRadius: 12, alignItems: "center", justifyContent: "center", flexDirection: "row", gap: 6 },
  tabOn: { backgroundColor: C.primary },
  list: { backgroundColor: C.white, borderRadius: 16, borderWidth: 1, borderColor: C.line, overflow: "hidden" },
  row: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 12, paddingLeft: 14, paddingRight: 12 },
  sep: { borderTopWidth: 1, borderTopColor: C.line },
  dot: { color: C.amber, fontSize: 13 },
  arrow: { width: 36, height: 36, borderRadius: 18, backgroundColor: C.primaryXlight, alignItems: "center", justifyContent: "center" },
  badge: { backgroundColor: C.amber, borderRadius: 999, minWidth: 20, height: 20, alignItems: "center", justifyContent: "center", paddingHorizontal: 5 },
  title: { fontSize: 16, lineHeight: 22, fontWeight: "800", color: C.ink, marginTop: 10 },
  body: { fontSize: 14.5, color: C.ink, opacity: 0.85, marginTop: 4, lineHeight: 21 },
  from: { fontSize: 12.5, color: C.muted, marginTop: 8 },
});
