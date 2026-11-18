import Ionicons from "@expo/vector-icons/Ionicons";
import { router } from "expo-router";
import { useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import type { Entitlements } from "@/api/types";
import { useAuth } from "@/auth/AuthProvider";
import { Pressable } from "@/components/Tap";
import { Text, TextInput } from "@/components/Text";
import { useApi } from "@/hooks/useApi";
import { helpFor } from "@/help";
import { useLang } from "@/i18n";
import { C, R } from "@/theme";

/**
 * Help (like the website's Help / Guide): the chapters for a parent or a student, each opening to numbered steps,
 * with a search box on top.
 */
export default function Help() {
  const { me } = useAuth();
  const { t, hi } = useLang();
  const ent = useApi<Entitlements>(me ? "/me/entitlements" : null);
  const [term, setTerm] = useState("");
  const [open, setOpen] = useState<string | null>(null);

  const all = helpFor(me?.kind === "guardian" ? "parent" : "student", ent.data?.modules);
  const lang = hi ? "hi" : "en";
  const q = term.trim().toLowerCase();
  const shown = q
    ? all.filter((c) => [c.title[lang], c.intro[lang], ...c.steps.map((s) => s[lang])].join(" ").toLowerCase().includes(q))
    : all;

  return (
    <ScrollView style={{ backgroundColor: C.ground }} contentContainerStyle={s.page} keyboardShouldPersistTaps="handled">
      <Text style={s.lead}>{t("Short guides to every part of the app. Press one to open it.", "ऐप के हर हिस्से की छोटी गाइड। खोलने के लिए किसी को दबाएँ।")}</Text>

      <View style={s.search}>
        <Ionicons name="search" size={18} color={C.muted} />
        <TextInput
          value={term}
          onChangeText={setTerm}
          placeholder={t("Search help", "मदद में खोजें")}
          placeholderTextColor="#9aa4b2"
          style={s.searchInput}
          returnKeyType="search"
        />
        {term ? (
          <Pressable onPress={() => setTerm("")} hitSlop={8} accessibilityLabel={t("Clear", "साफ़ करें")}>
            <Ionicons name="close-circle" size={18} color={C.muted} />
          </Pressable>
        ) : null}
      </View>

      {shown.length === 0 && <Text style={s.none}>{t("Nothing found. Try another word.", "कुछ नहीं मिला। कोई और शब्द आज़माएँ।")}</Text>}

      {shown.map((c) => {
        const isOpen = open === c.id || !!q;
        return (
          <View key={c.id} style={s.card}>
            <Pressable onPress={() => setOpen(isOpen && !q ? null : c.id)} accessibilityRole="button" accessibilityState={{ expanded: isOpen }}
              style={({ pressed }) => [s.head, pressed && { backgroundColor: C.wash }]}>
              <View style={[s.icon, { backgroundColor: c.bg }]}><Ionicons name={c.icon} size={18} color={c.tint} /></View>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={s.title}>{c.title[lang]}</Text>
                <Text style={s.intro} numberOfLines={isOpen ? undefined : 1}>{c.intro[lang]}</Text>
              </View>
              <Ionicons name={isOpen ? "chevron-up" : "chevron-down"} size={20} color={C.muted} />
            </Pressable>
            {isOpen && (
              <View style={s.body}>
                {c.steps.map((st, i) => (
                  <View key={i} style={s.step}>
                    <View style={s.num}><Text style={s.numText}>{i + 1}</Text></View>
                    <Text style={s.stepText}>{st[lang]}</Text>
                  </View>
                ))}
              </View>
            )}
          </View>
        );
      })}

      {/* Still stuck: ask the office */}
      <Pressable onPress={() => router.push("/queries")} accessibilityRole="button" style={({ pressed }) => [s.ask, pressed && { opacity: 0.85 }]}>
        <Ionicons name="chatbubbles" size={18} color={C.white} />
        <Text style={s.askText}>{t("Still need help? Ask the school", "और मदद चाहिए? स्कूल से पूछें")}</Text>
      </Pressable>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  page: { padding: 16, gap: 10, paddingBottom: 32 },
  lead: { color: C.muted, fontSize: 14.5 },
  search: { flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: C.white, borderRadius: R.md, borderWidth: 1, borderColor: C.edge, paddingHorizontal: 12, minHeight: 46 },
  searchInput: { flex: 1, fontSize: 15, color: C.ink, paddingVertical: 8 },
  none: { color: C.muted, textAlign: "center", paddingVertical: 16 },
  card: { backgroundColor: C.white, borderRadius: 16, borderWidth: 1, borderColor: C.line, overflow: "hidden" },
  head: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 14, paddingVertical: 12 },
  icon: { width: 36, height: 36, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  title: { fontSize: 15.5, fontWeight: "800", color: C.ink },
  intro: { fontSize: 13, color: C.muted, marginTop: 1 },
  body: { borderTopWidth: 1, borderTopColor: C.line, paddingHorizontal: 14, paddingVertical: 10, gap: 10 },
  step: { flexDirection: "row", gap: 10, alignItems: "flex-start" },
  num: { width: 24, height: 24, borderRadius: 12, backgroundColor: C.primary, alignItems: "center", justifyContent: "center", marginTop: 1 },
  numText: { color: C.white, fontSize: 12, fontWeight: "800" },
  stepText: { flex: 1, fontSize: 14.5, color: C.ink, lineHeight: 21 },
  ask: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, minHeight: 48, borderRadius: R.md, backgroundColor: C.primary, marginTop: 6 },
  askText: { color: C.white, fontWeight: "700", fontSize: 15 },
});
