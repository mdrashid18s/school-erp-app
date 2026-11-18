import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { api } from "@/api/client";
import { openProtectedFile } from "@/api/files";
import { RefreshControl, ScrollView, StyleSheet, View } from "react-native";
import { Pressable } from "@/components/Tap";
import { Text } from "@/components/Text";
import type { Notice, NoticeSummary } from "@/api/types";
import { Button, Card, Empty, ErrorBox, fmtDate, Loading, Pill } from "@/components/ui";
import { useApi } from "@/hooks/useApi";
import { useAuth } from "@/auth/AuthProvider";
import { useLang } from "@/i18n";
import { familyPath, useChild, useFamilyChildId } from "@/parent/ChildProvider";
import { C } from "@/theme";

const KIND: Record<string, [string, string]> = {
  fee: ["Fees", "फ़ीस"], holiday: ["Holiday", "छुट्टी"], meeting: ["Meeting", "बैठक"], exam: ["Exam", "परीक्षा"],
  event: ["Event", "कार्यक्रम"], notice: ["Notice", "सूचना"], homework: ["Homework", "गृहकार्य"],
};

/**
 * Announcements, like the website: "Your announcements" (sent by name) and "Announcements" (class / school).
 * One screen and one API for a student and a parent: /family/children/{id}/notices… (the student's own id, or the
 * parent's current child). Only the student's own opening marks a notice read (the server decides).
 */
export default function Notices() {
  const { t, hi } = useLang();
  const { me } = useAuth();
  const { current } = useChild();
  const parent = me?.kind === "guardian";
  const child = useFamilyChildId();
  const at = (p: string) => familyPath(child, `/notices${p}`)!;
  const q = useApi<NoticeSummary>(familyPath(child, "/notices/summary"));
  const [tab, setTab] = useState<"personal" | "general">("personal");
  const [open, setOpen] = useState<string | null>(null);
  const [fileBusy, setFileBusy] = useState<string | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const qc = useQueryClient();
  // Opening a notice marks it read on the server (as on the website), then the counts refresh.
  const expand = async (n: Notice) => {
    setOpen(open === n.id ? null : n.id);
    if (!n.is_read) {
      await api(at(`/${n.id}`)).catch(() => {});
      void q.refetch();
      void qc.invalidateQueries({ queryKey: [parent ? "/parent/home" : "/student/home"] });
    }
  };
  const attachment = async (n: Notice) => {
    setFileBusy(n.id);
    setFileError(null);
    try {
      await openProtectedFile(at(`/${n.id}/attachment`), `${n.title}.pdf`);
    } catch {
      setFileError(t("Could not open the attachment.", "संलग्न फ़ाइल नहीं खुली।"));
    } finally {
      setFileBusy(null);
    }
  };
  if (q.isLoading) return <Loading />;
  const d = q.data;
  const list: Notice[] = d ? d[tab].latest : [];

  return (
    <ScrollView
      style={{ backgroundColor: C.ground }}
      contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 32 }}
      refreshControl={<RefreshControl refreshing={q.isRefetching} onRefresh={() => void q.refetch()} colors={[C.primary]} />}
    >
      {q.errorText && <ErrorBox message={q.errorText} onRetry={q.refetch} />}
      {parent && current ? <Text style={{ color: C.muted, fontSize: 14 }}>🎒 {t("For", "किसके लिए")}: <Text style={{ fontWeight: "700", color: C.ink }}>{current.name}</Text></Text> : null}
      <View style={s.tabs}>
        {(["personal", "general"] as const).map((k) => {
          const on = tab === k;
          const unread = d?.[k].unread ?? 0;
          return (
            <Pressable key={k} onPress={() => setTab(k)} style={[s.tab, on && s.tabOn]} accessibilityRole="tab" accessibilityState={{ selected: on }}>
              <Text style={{ fontWeight: "800", color: on ? C.ink : C.muted }}>{k === "personal" ? t("Your announcements", "आपकी घोषणाएँ") : t("Announcements", "घोषणाएँ")}</Text>
              {unread > 0 && <View style={s.badge}><Text style={{ color: C.white, fontSize: 11, fontWeight: "800" }}>{unread}</Text></View>}
            </Pressable>
          );
        })}
      </View>

      {fileError && <ErrorBox message={fileError} />}
      {list.length === 0 && <Card><Empty text={t("Nothing here yet.", "अभी यहाँ कुछ नहीं है।")} /></Card>}
      {list.map((n) => (
        <Pressable key={n.id} onPress={() => void expand(n)}>
          <Card style={!n.is_read ? { borderColor: C.primary } : undefined}>
            <View style={{ flexDirection: "row", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
              <Pill text={(KIND[n.kind] ?? KIND.notice)[hi ? 1 : 0]} tone={n.priority === "urgent" ? "bad" : "info"} />
              {!n.is_read && <Pill text={t("New", "नई")} tone="due" />}
              <Text style={{ marginLeft: "auto", color: C.muted, fontSize: 12 }}>{fmtDate(n.sent_at, hi)}</Text>
            </View>
            <Text style={s.title}>{n.title}</Text>
            <Text style={s.body} numberOfLines={open === n.id ? undefined : 2}>{n.body}</Text>
            {n.sender?.name ? <Text style={s.from}>{t("From", "भेजने वाले:")} {n.sender.name}</Text> : null}
            {open === n.id && n.has_attachment && (
              <Button title={fileBusy === n.id ? t("Opening…", "खुल रही है…") : t("Open attachment", "संलग्न फ़ाइल खोलें")} tone="ghost" busy={fileBusy === n.id} onPress={() => void attachment(n)} style={{ marginTop: 10, minHeight: 44 }} />
            )}
          </Card>
        </Pressable>
      ))}
      <Text style={{ textAlign: "center", color: C.muted, fontSize: 12 }}>{t("Showing the latest announcements. Tap one to read it in full.", "नवीनतम घोषणाएँ दिख रही हैं। पूरा पढ़ने के लिए किसी पर टैप करें।")}</Text>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  tabs: { flexDirection: "row", gap: 6, backgroundColor: C.wash, borderRadius: 16, padding: 5, borderWidth: 1, borderColor: C.line },
  tab: { flex: 1, minHeight: 46, borderRadius: 12, alignItems: "center", justifyContent: "center", flexDirection: "row", gap: 6 },
  tabOn: { backgroundColor: C.white },
  badge: { backgroundColor: C.amber, borderRadius: 999, minWidth: 20, height: 20, alignItems: "center", justifyContent: "center", paddingHorizontal: 5 },
  title: { fontSize: 16, fontWeight: "800", color: C.ink, marginTop: 10 },
  body: { fontSize: 14.5, color: C.ink, opacity: 0.85, marginTop: 4, lineHeight: 21 },
  from: { fontSize: 12.5, color: C.muted, marginTop: 8 },
});
