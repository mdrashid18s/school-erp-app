import Ionicons from "@expo/vector-icons/Ionicons";
import { Redirect, router } from "expo-router";
import { ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { homeHref, useAuth } from "@/auth/AuthProvider";
import { LanguageMenu } from "@/components/LanguageMenu";
import { Text } from "@/components/Text";
import { Button, Loading } from "@/components/ui";
import { useLang } from "@/i18n";
import { C, R } from "@/theme";

/** Landing page: what the app is, and the Sign in button. A saved login goes straight to the student's dashboard. */
export default function Landing() {
  const { phase, me } = useAuth();
  const { t } = useLang();
  if (phase === "loading") return <Loading />;
  if (phase === "signedIn") return <Redirect href={homeHref(me)} />;

  const features: { icon: keyof typeof Ionicons.glyphMap; tint: string; bg: string; title: string; text: string }[] = [
    { icon: "book", tint: "#7c3aed", bg: "#f1eafe", title: t("Homework", "गृहकार्य"), text: t("See what is due and tick it off when done", "क्या बाकी है देखें और पूरा होने पर टिक करें") },
    { icon: "trophy", tint: "#d97706", bg: "#fff4e0", title: t("Results", "परिणाम"), text: t("Report cards, marks and grade for every exam", "हर परीक्षा का रिपोर्ट कार्ड, अंक और ग्रेड") },
    { icon: "time", tint: "#0b68b0", bg: "#e6f2fb", title: t("Timetable", "समय-सारणी"), text: t("Today's periods and the whole week", "आज के पीरियड और पूरा सप्ताह") },
    { icon: "megaphone", tint: "#e11d48", bg: "#fdecf0", title: t("Announcements", "घोषणाएँ"), text: t("Notices from your school and class teacher", "स्कूल और कक्षा अध्यापक की सूचनाएँ") },
  ];

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.primary }} edges={["top"]}>
      <ScrollView contentContainerStyle={{ flexGrow: 1 }} bounces={false}>
        <View style={s.hero}>
          <View style={s.bubble} />
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" }}>
            <View style={s.logo}>
              <Ionicons name="school" size={34} color={C.primaryDark} />
            </View>
            <LanguageMenu />
          </View>
          <Text style={s.brand}>School ERP</Text>
          <Text style={s.tag}>{t("Your school in your pocket — homework, results, timetable and notices, in one simple app.", "आपका स्कूल आपकी जेब में — गृहकार्य, परिणाम, समय-सारणी और सूचनाएँ, एक आसान ऐप में।")}</Text>
        </View>

        <View style={s.sheet}>
          <Text style={s.h2}>{t("For students and parents", "विद्यार्थियों और अभिभावकों के लिए")}</Text>
          {features.map((f) => (
            <View key={f.icon} style={s.feature}>
              <View style={[s.featureIcon, { backgroundColor: f.bg }]}>
                <Ionicons name={f.icon} size={22} color={f.tint} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={s.featureTitle}>{f.title}</Text>
                <Text style={s.featureText}>{f.text}</Text>
              </View>
            </View>
          ))}

          <View style={{ flex: 1 }} />
          <Button title={t("Sign in", "साइन इन करें")} onPress={() => router.push("/signin")} style={{ marginTop: 24 }} />
          <Text style={s.small}>{t("Use the school code, login ID and password your school gave you.", "स्कूल से मिला स्कूल कोड, लॉगिन आईडी और पासवर्ड इस्तेमाल करें।")}</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  hero: { paddingHorizontal: 24, paddingTop: 24, paddingBottom: 48, overflow: "hidden" },
  bubble: { position: "absolute", right: -70, top: -60, width: 220, height: 220, borderRadius: 110, backgroundColor: "rgba(255,255,255,0.10)" },
  logo: { width: 64, height: 64, borderRadius: 18, backgroundColor: C.amber, alignItems: "center", justifyContent: "center", marginBottom: 18 },
  brand: { color: C.white, fontSize: 32, fontWeight: "700" },
  tag: { color: "#d8e9f7", fontSize: 16, lineHeight: 23, marginTop: 6 },
  sheet: { flex: 1, backgroundColor: C.ground, borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 24, paddingBottom: 36 },
  h2: { fontSize: 13, fontWeight: "700", color: C.muted, letterSpacing: 1.2, textTransform: "uppercase", marginBottom: 12 },
  feature: { flexDirection: "row", alignItems: "center", gap: 14, backgroundColor: C.white, borderRadius: R.lg, borderWidth: 1, borderColor: C.line, padding: 14, marginBottom: 10 },
  featureIcon: { width: 46, height: 46, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  featureTitle: { fontSize: 16, fontWeight: "700", color: C.ink },
  featureText: { fontSize: 13.5, color: C.muted, marginTop: 1 },
  small: { textAlign: "center", color: C.muted, fontSize: 13, marginTop: 12 },
});
