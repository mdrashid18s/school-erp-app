import { useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, View } from "react-native";
import { Pressable } from "@/components/Tap";
import { Text } from "@/components/Text";
import { api, ApiError } from "@/api/client";
import type { QueryThread, QueryTopic } from "@/api/types";
import { Button, Card, ErrorBox, Field } from "@/components/ui";
import { C } from "@/theme";
import { TOPICS } from "@/constants";
import { useAuth } from "@/auth/AuthProvider";
import { useLang } from "@/i18n";
import { useChild } from "@/parent/ChildProvider";
import { shortName } from "@/format";

/** A new question to the school office: topic, subject and message. */
export default function NewQuery() {
  const { t, hi } = useLang();
  const { me } = useAuth();
  const { kids, current } = useChild();
  const parent = me?.kind === "guardian";
  const qc = useQueryClient();
  // A parent asks about one of their children (the one they are looking at, unless they pick another).
  const [kid, setKid] = useState<string | null>(current?.id ?? null);
  const [topic, setTopic] = useState<QueryTopic>("general");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const send = async () => {
    if (!subject.trim() || !message.trim()) return setError(t("Please write a subject and your message.", "कृपया विषय और अपना संदेश लिखें।"));
    if (subject.trim().length < 5 || !/\p{L}{2}/u.test(subject)) return setError(t("Write a clear subject in words (at least 5 characters).", "साफ़ विषय शब्दों में लिखें (कम से कम 5 अक्षर)।"));
    if (message.trim().length < 10 || !/\p{L}{2}/u.test(message)) return setError(t("Write your message in words (at least 10 characters).", "अपना संदेश शब्दों में लिखें (कम से कम 10 अक्षर)।"));
    setBusy(true);
    setError(null);
    try {
      const th = await api<QueryThread>("/my/queries", { body: { topic, subject: subject.trim(), message: message.trim(), ...(parent && kid ? { student_id: kid } : {}) } });
      await qc.invalidateQueries({ queryKey: ["/my/queries"] });
      router.replace({ pathname: "/query/[id]", params: { id: th.id } });
    } catch (e) {
      setError(e instanceof ApiError ? e.message : t("Could not send. Try again.", "भेजा नहीं जा सका। फिर कोशिश करें।"));
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: C.ground }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 32 }} keyboardShouldPersistTaps="handled">
        <Card>
          {parent && kids.length > 1 && (
            <>
              <Text style={{ fontSize: 14, fontWeight: "700", color: C.ink, marginBottom: 8 }}>{t("About which child?", "किस बच्चे के बारे में?")}</Text>
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 16 }}>
                {kids.map((k) => {
                  const on = kid === k.id;
                  return (
                    <Pressable key={k.id} onPress={() => setKid(k.id)} disabled={busy} accessibilityRole="radio" accessibilityState={{ selected: on }}
                      style={{ borderWidth: 1, borderColor: on ? C.primary : C.edge, backgroundColor: on ? C.primaryXlight : C.white, borderRadius: 999, paddingHorizontal: 14, paddingVertical: 8 }}>
                      <Text style={{ color: on ? C.primaryDark : C.ink, fontWeight: "700" }}>🎒 {shortName(k.name, k.first_name)}</Text>
                    </Pressable>
                  );
                })}
              </View>
            </>
          )}
          <Text style={{ fontSize: 14, fontWeight: "700", color: C.ink, marginBottom: 8 }}>{t("Topic", "विषय-क्षेत्र")}</Text>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 16 }}>
            {(Object.keys(TOPICS) as QueryTopic[]).map((k) => {
              const on = topic === k;
              return (
                <Pressable key={k} onPress={() => setTopic(k)} accessibilityRole="radio" accessibilityState={{ selected: on }}
                  style={{ borderWidth: 1, borderColor: on ? C.primary : C.edge, backgroundColor: on ? C.primaryXlight : C.white, borderRadius: 999, paddingHorizontal: 14, paddingVertical: 8 }}>
                  <Text style={{ color: on ? C.primaryDark : C.ink, fontWeight: "700" }}>{TOPICS[k][hi ? 1 : 0]}</Text>
                </Pressable>
              );
            })}
          </View>
          <Field label={t("Subject", "विषय")} value={subject} onChangeText={setSubject} maxLength={150} placeholder={t("e.g. Bonafide certificate", "जैसे बोनाफ़ाइड प्रमाणपत्र")} editable={!busy} />
          <Field label={t("Your message", "आपका संदेश")} value={message} onChangeText={setMessage} maxLength={3000} multiline numberOfLines={6} textAlignVertical="top"
            style={{ minHeight: 130, paddingTop: 12 }} placeholder={t("Write your question…", "अपना सवाल लिखें…")} editable={!busy} />
          {error && <ErrorBox message={error} />}
          <Button title={t("Send to school", "स्कूल को भेजें")} onPress={send} busy={busy} />
        </Card>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
