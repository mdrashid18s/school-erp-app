import Ionicons from "@expo/vector-icons/Ionicons";
import { router, useLocalSearchParams } from "expo-router";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAuth } from "@/auth/AuthProvider";
import { useDialog } from "@/components/Dialog";
import { LanguageMenu } from "@/components/LanguageMenu";
import { Text } from "@/components/Text";
import { Initials, Loading } from "@/components/ui";
import { useLang } from "@/i18n";
import { kidClass, useChild } from "@/parent/ChildProvider";
import { C, R } from "@/theme";

/**
 * A parent of two or more children picks whose school day to see, right after signing in (like the website). Every page
 * then shows that child; they can switch any time from My Profile.
 */
export default function ChooseChild() {
  const { me, phase, signOut } = useAuth();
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

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.primary }} edges={["top"]}>
      <ScrollView style={{ backgroundColor: C.ground }} contentContainerStyle={{ paddingBottom: 32 }}>
        <View style={s.band}>
          <View style={s.bubble} />
          <View style={{ flexDirection: "row", justifyContent: "flex-end" }}>
            <LanguageMenu />
          </View>
          <Text style={s.h1}>{t("Hello", "नमस्ते")}, {me.profile?.name ?? ""} 👋</Text>
          <Text style={s.sub}>{t("Whose school day would you like to see? You can switch any time from My Profile.", "किस बच्चे की जानकारी देखनी है? बाद में ‘मेरी प्रोफ़ाइल’ से बदल सकते हैं।")}</Text>
        </View>

        <View style={{ paddingHorizontal: 16, marginTop: -28, gap: 12 }}>
          {kids.map((k) => {
            const on = current?.id === k.id;
            return (
              <Pressable key={k.id} onPress={() => pick(k.id)} accessibilityRole="button" accessibilityLabel={`${t("Open", "खोलें")} ${k.name}`}
                style={({ pressed }) => [s.kid, on && { borderColor: C.primary }, pressed && { opacity: 0.88 }]}>
                <Initials name={k.name} size={54} />
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={s.name} numberOfLines={1}>{k.name}</Text>
                  <Text style={s.meta}>
                    {[kidClass(k, hi), k.roll_no ? `${t("Roll no.", "रोल नं.")} ${k.roll_no}` : ""].filter(Boolean).join(" · ") || t("Class not assigned", "कक्षा नहीं दी गई")}
                  </Text>
                  {on && <Text style={s.last}>{t("Seen last time", "पिछली बार देखा")}</Text>}
                </View>
                <View style={s.open}>
                  <Text style={{ color: C.white, fontWeight: "700" }}>{t("Open", "खोलें")}</Text>
                  <Ionicons name="chevron-forward" size={16} color={C.white} />
                </View>
              </Pressable>
            );
          })}
          <Pressable onPress={() => void logout()} style={s.logout} accessibilityRole="button">
            <Ionicons name="log-out-outline" size={18} color={C.red} />
            <Text style={{ color: C.red, fontWeight: "700" }}>{t("Log out", "लॉग आउट")}</Text>
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  band: { backgroundColor: C.primary, paddingHorizontal: 20, paddingTop: 8, paddingBottom: 52, overflow: "hidden" },
  bubble: { position: "absolute", right: -60, top: -60, width: 200, height: 200, borderRadius: 100, backgroundColor: "rgba(255,255,255,0.10)" },
  h1: { fontSize: 26, fontWeight: "700", color: C.white, marginTop: 6 },
  sub: { fontSize: 15, color: "#d8e9f7", marginTop: 4, lineHeight: 21 },
  kid: { flexDirection: "row", alignItems: "center", gap: 14, backgroundColor: C.white, borderRadius: R.xl, borderWidth: 1.5, borderColor: C.line, padding: 16, elevation: 3, shadowColor: "#0b2540", shadowOpacity: 0.08, shadowRadius: 10, shadowOffset: { width: 0, height: 4 } },
  name: { fontSize: 18, fontWeight: "800", color: C.ink },
  meta: { fontSize: 14, color: C.muted, marginTop: 2 },
  last: { fontSize: 12, color: C.primary, fontWeight: "700", marginTop: 4 },
  open: { flexDirection: "row", alignItems: "center", gap: 2, backgroundColor: C.primary, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8 },
  logout: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, minHeight: 48, marginTop: 8 },
});
