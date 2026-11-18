import Ionicons from "@expo/vector-icons/Ionicons";
import { Image } from "expo-image";
import { router, useLocalSearchParams } from "expo-router";
import { ScrollView, StyleSheet, View } from "react-native";
import { Pressable } from "@/components/Tap";
import { SafeAreaView } from "react-native-safe-area-context";
import { mediaUrl } from "@/api/client";
import { useAuth } from "@/auth/AuthProvider";
import { useDialog } from "@/components/Dialog";
import { LanguageMenu } from "@/components/LanguageMenu";
import { Text } from "@/components/Text";
import { Loading } from "@/components/ui";
import { useLang } from "@/i18n";
import { kidClass, useChild } from "@/parent/ChildProvider";
import { C, R } from "@/theme";

/** Each child's own colour (the DP ring, initials and the open button), in turn, so two children never look alike. */
const TONES = [
  { ring: "#6366f1", bg: "#eef2ff", ink: "#4338ca" },
  { ring: "#10b981", bg: "#ecfdf5", ink: "#047857" },
  { ring: "#f59e0b", bg: "#fffbeb", ink: "#b45309" },
  { ring: "#ec4899", bg: "#fdf2f8", ink: "#be185d" },
] as const;

const INDIGO = "#4f46e5";
const SLATE = "#1e293b";

const initials = (name: string) =>
  name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]?.toUpperCase()).join("") || "?";

/**
 * A parent of two or more children picks whose school day to see, right after signing in (like the website): the
 * portal's blue top bar, a greeting for the parent, then one card per child. Every page then shows that child; they
 * can switch any time from "Switch child" on the dashboard.
 */
export default function ChooseChild() {
  const { me, phase, signOut, school, schoolCode } = useAuth();
  const { kids, current, choose, ready } = useChild();
  const { t, hi } = useLang();
  const confirm = useDialog();
  const first = useLocalSearchParams<{ first?: string }>().first === "1";

  if (phase === "loading" || !ready) return <Loading />;
  if (phase !== "signedIn" || me?.kind !== "guardian") return <Loading />;

  const pick = (id: string) => {
    choose(id);
    // Opened from "Switch child": back to where they were. Right after signing in (first=1): open the dashboard.
    if (!first && router.canGoBack()) router.back();
    else router.replace("/(parent)");
  };
  const logout = async () => {
    if (await confirm({ title: t("Log out?", "लॉग आउट करें?"), confirmText: t("Log out", "लॉग आउट"), tone: "danger", icon: "log-out-outline" })) {
      await signOut(); // the root layout then opens the landing page
    }
  };

  const logo = mediaUrl(school?.logo_url);
  const parentName = me.profile?.name ?? "";

  return (
    <View style={{ flex: 1, backgroundColor: C.ground }}>
      {/* The portal's blue top bar: school, language, Log out */}
      <SafeAreaView edges={["top"]} style={{ backgroundColor: C.primary }}>
        <View style={s.bar}>
          {logo ? (
            <Image source={{ uri: logo, headers: schoolCode ? { "X-School-Code": schoolCode } : undefined }} style={s.logo} contentFit="contain" />
          ) : (
            <View style={[s.logo, { backgroundColor: C.amber, alignItems: "center", justifyContent: "center" }]}>
              <Ionicons name="school" size={20} color={C.primaryDark} />
            </View>
          )}
          <Text style={s.school} numberOfLines={1}>{school?.name ?? "School ERP"}</Text>
          <LanguageMenu />
          {!first && router.canGoBack() ? (
            <Pressable onPress={() => router.back()} hitSlop={8} style={s.icon} accessibilityRole="button" accessibilityLabel={t("Close", "बंद करें")}>
              <Ionicons name="close" size={24} color={C.white} />
            </Pressable>
          ) : (
            <Pressable onPress={() => void logout()} hitSlop={8} style={s.icon} accessibilityRole="button" accessibilityLabel={t("Log out", "लॉग आउट")}>
              <Ionicons name="log-out-outline" size={23} color={C.white} />
            </Pressable>
          )}
        </View>
      </SafeAreaView>

      <ScrollView contentContainerStyle={s.page}>
        {/* Greeting for the parent */}
        <View>
          <Text style={s.hello}>
            {t("Hello", "नमस्ते")}, <Text style={s.helloName}>{parentName}</Text> 👋
          </Text>
          <View style={s.accent} />
          <Text style={s.sub}>
            {first
              ? t("Whose school day would you like to see? You can switch any time from the dashboard.", "किस बच्चे की जानकारी देखनी है? बाद में डैशबोर्ड से कभी भी बदल सकते हैं।")
              : t("Pick a child — every page will show their details.", "बच्चा चुनिए — हर पेज पर उसी की जानकारी दिखेगी।")}
          </Text>
        </View>

        <Text style={s.label}>{t("Your children", "आपके बच्चे")} · {kids.length}</Text>

        {/* One card per child, one per line */}
        <View style={{ gap: 12 }}>
          {kids.map((k, i) => {
            const tone = TONES[i % TONES.length];
            const viewing = !first && current?.id === k.id;
            const meta = [kidClass(k, hi), k.roll_no ? `${t("Roll no.", "रोल नं.")} ${k.roll_no}` : ""].filter(Boolean).join(" · ") || t("Class not assigned", "कक्षा नहीं दी गई");
            return (
              <Pressable
                key={k.id}
                onPress={() => pick(k.id)}
                accessibilityRole="button"
                accessibilityLabel={`${t("Open", "खोलें")} ${k.name}`}
                style={({ pressed }) => [s.card, viewing && { borderColor: tone.ring, borderWidth: 1.5 }, pressed && { transform: [{ scale: 0.985 }], backgroundColor: C.wash }]}
              >
                <View style={[s.ring, { borderColor: tone.ring }]}>
                  <View style={[s.dp, { backgroundColor: tone.bg }]}>
                    <Text style={[s.dpText, { color: tone.ink }]}>{initials(k.name)}</Text>
                  </View>
                </View>

                <View style={{ flex: 1, minWidth: 0 }}>
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                    <Text style={s.name} numberOfLines={1}>{k.name}</Text>
                    {viewing && (
                      <View style={[s.now, { backgroundColor: tone.bg }]}>
                        <Text style={[s.nowText, { color: tone.ink }]}>{t("Viewing", "देख रहे हैं")}</Text>
                      </View>
                    )}
                  </View>
                  <Text style={s.meta} numberOfLines={1}>{meta}</Text>
                  {k.admission_no ? <Text style={s.adm} numberOfLines={1}>{k.admission_no}</Text> : null}
                </View>

                <View style={[s.go, { backgroundColor: tone.ring }]}>
                  <Ionicons name="chevron-forward" size={20} color={C.white} />
                </View>
              </Pressable>
            );
          })}
        </View>

        <View style={s.tip}>
          <Ionicons name="swap-horizontal" size={16} color={C.primary} />
          <Text style={s.tipText}>{t("Switch child any time from the dashboard.", "डैशबोर्ड से कभी भी बच्चा बदल सकते हैं।")}</Text>
        </View>
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  bar: { flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 14, paddingVertical: 10, backgroundColor: C.primary },
  logo: { width: 36, height: 36, borderRadius: 10, backgroundColor: C.white },
  school: { flex: 1, minWidth: 0, color: C.white, fontSize: 16, fontWeight: "700" },
  icon: { width: 38, height: 38, borderRadius: 8, alignItems: "center", justifyContent: "center" },

  // Starts right under the top bar (not centred on the screen).
  page: { paddingHorizontal: 18, paddingTop: 18, paddingBottom: 36, gap: 16 },
  hello: { fontSize: 27, fontWeight: "800", color: SLATE, lineHeight: 35 },
  helloName: { fontSize: 27, fontWeight: "800", color: INDIGO },
  accent: { width: 44, height: 4, borderRadius: 2, backgroundColor: INDIGO, opacity: 0.8, marginTop: 10 },
  sub: { fontSize: 15, color: C.muted, lineHeight: 22, marginTop: 10 },
  label: { fontSize: 12, fontWeight: "800", color: C.muted, letterSpacing: 1.1, textTransform: "uppercase", marginBottom: -6 },

  card: {
    flexDirection: "row", alignItems: "center", gap: 14, backgroundColor: C.white, borderRadius: R.xl, borderWidth: 1, borderColor: C.line,
    paddingVertical: 14, paddingLeft: 14, paddingRight: 12,
    elevation: 2, shadowColor: "#0b2540", shadowOpacity: 0.07, shadowRadius: 10, shadowOffset: { width: 0, height: 3 },
  },
  ring: { width: 60, height: 60, borderRadius: 30, borderWidth: 2.5, alignItems: "center", justifyContent: "center" },
  dp: { width: 50, height: 50, borderRadius: 25, alignItems: "center", justifyContent: "center" },
  dpText: { fontSize: 18, fontWeight: "800" },
  name: { flexShrink: 1, fontSize: 17, fontWeight: "800", color: C.ink },
  now: { borderRadius: 999, paddingHorizontal: 8, paddingVertical: 2 },
  nowText: { fontSize: 11, fontWeight: "800" },
  meta: { fontSize: 14, color: C.muted, marginTop: 2 },
  adm: { fontSize: 12, color: C.muted, marginTop: 2, letterSpacing: 0.4 },
  go: { width: 38, height: 38, borderRadius: 19, alignItems: "center", justifyContent: "center" },

  tip: {
    flexDirection: "row", alignItems: "center", gap: 8, alignSelf: "center", backgroundColor: C.primaryXlight,
    borderRadius: 999, paddingHorizontal: 14, paddingVertical: 8,
  },
  tipText: { fontSize: 13, color: C.primaryDark, fontWeight: "600", flexShrink: 1 },
});
