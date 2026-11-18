import Ionicons from "@expo/vector-icons/Ionicons";
import { useQueryClient } from "@tanstack/react-query";
import { useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, RefreshControl, ScrollView, StyleSheet, View } from "react-native";
import { Pressable } from "@/components/Tap";
import { Text, TextInput } from "@/components/Text";
import { api, ApiError } from "@/api/client";
import type { QueryThread } from "@/api/types";
import { ErrorBox, Loading, Pill } from "@/components/ui";
import { useApi } from "@/hooks/useApi";
import { C } from "@/theme";
import { STATUS, TOPICS } from "@/constants";
import { dateLocale, useLang } from "@/i18n";

const when = (d: string, hi: boolean) => new Date(d).toLocaleString(dateLocale(hi), { day: "2-digit", month: "short", hour: "numeric", minute: "2-digit" });

/** One question: the conversation with the office (school replies on the left) and a box to write again. */
export default function QueryThreadScreen() {
  const { t: tr, hi } = useLang();
  const { id } = useLocalSearchParams<{ id: string }>();
  const q = useApi<QueryThread>(id ? `/my/queries/${id}` : null);
  const qc = useQueryClient();
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (q.isLoading) return <Loading />;
  const t = q.data;

  const reply = async () => {
    if (!text.trim() || busy) return;
    setBusy(true);
    setError(null);
    try {
      await api(`/my/queries/${id}/reply`, { body: { message: text.trim() } });
      setText("");
      await Promise.all([q.refetch(), qc.invalidateQueries({ queryKey: ["/my/queries"] })]);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : tr("Could not send.", "भेजा नहीं जा सका।"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: C.ground }} behavior={Platform.OS === "ios" ? "padding" : undefined} keyboardVerticalOffset={90}>
      <ScrollView contentContainerStyle={{ padding: 16, gap: 10, paddingBottom: 24 }} refreshControl={<RefreshControl refreshing={q.isRefetching} onRefresh={() => void q.refetch()} colors={[C.primary]} />}>
        {q.errorText && <ErrorBox message={q.errorText} onRetry={q.refetch} />}
        {t && (
          <>
            <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap" }}>
              <Pill text={TOPICS[t.topic]?.[hi ? 1 : 0] ?? t.topic} tone="info" />
              <Pill text={STATUS[t.status][hi ? 1 : 0]} tone={STATUS[t.status][2]} />
            </View>
            <Text style={s.subject}>{t.subject}</Text>
            {t.messages.map((m) => (
              <View key={m.id} style={[s.bubble, m.from_school ? s.school : s.mine]}>
                <Text style={[s.who, m.from_school ? { color: C.primaryDark } : { color: C.white }]}>{m.from_school ? tr("School office", "स्कूल ऑफ़िस") : tr("You", "आप")}</Text>
                <Text style={[s.body, !m.from_school && { color: C.white }]}>{m.body}</Text>
                <Text style={[s.time, !m.from_school && { color: "#d8e9f7" }]}>{when(m.created_at, hi)}</Text>
              </View>
            ))}
          </>
        )}
      </ScrollView>

      {t && t.status !== "closed" ? (
        <View style={s.composer}>
          {error ? <Text style={{ color: C.red, fontWeight: "600", marginBottom: 6 }}>⚠ {error}</Text> : null}
          <View style={{ flexDirection: "row", alignItems: "flex-end", gap: 8 }}>
            <TextInput value={text} onChangeText={setText} placeholder={tr("Write a reply…", "जवाब लिखें…")} placeholderTextColor="#9aa4b2" multiline maxLength={3000} style={s.input} editable={!busy} />
            <Pressable onPress={reply} disabled={busy || !text.trim()} style={[s.send, (busy || !text.trim()) && { opacity: 0.5 }]} accessibilityLabel={tr("Send", "भेजें")}>
              <Ionicons name={busy ? "hourglass-outline" : "send"} size={20} color={C.white} />
            </Pressable>
          </View>
        </View>
      ) : t ? (
        <Text style={{ textAlign: "center", color: C.muted, padding: 14 }}>{tr("This question is closed. Ask a new one if you need more help.", "यह सवाल बंद हो गया है। और मदद चाहिए तो नया सवाल पूछें।")}</Text>
      ) : null}
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  subject: { fontSize: 20, fontWeight: "800", color: C.ink, marginBottom: 4 },
  bubble: { maxWidth: "86%", borderRadius: 16, padding: 12 },
  school: { alignSelf: "flex-start", backgroundColor: C.white, borderWidth: 1, borderColor: C.line, borderTopLeftRadius: 4 },
  mine: { alignSelf: "flex-end", backgroundColor: C.primary, borderTopRightRadius: 4 },
  who: { fontSize: 12, fontWeight: "800", marginBottom: 3 },
  body: { fontSize: 15, color: C.ink, lineHeight: 21 },
  time: { fontSize: 11, color: C.muted, marginTop: 6, alignSelf: "flex-end" },
  composer: { borderTopWidth: 1, borderTopColor: C.line, backgroundColor: C.white, padding: 10 },
  input: { flex: 1, minHeight: 46, maxHeight: 120, borderWidth: 1, borderColor: C.edge, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 10, fontSize: 15, color: C.ink },
  send: { width: 46, height: 46, borderRadius: 23, backgroundColor: C.primary, alignItems: "center", justifyContent: "center" },
});
