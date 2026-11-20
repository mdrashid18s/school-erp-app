import Ionicons from "@expo/vector-icons/Ionicons";
import { Redirect, router } from "expo-router";
import { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { homeHref, useAuth } from "@/auth/AuthProvider";
import { LanguageMenu } from "@/components/LanguageMenu";
import { BRAND_LOGO, Splash } from "@/components/Splash";
import { Image } from "expo-image";
import { Text } from "@/components/Text";
import { Button } from "@/components/ui";
import { useLang } from "@/i18n";
import { C, R } from "@/theme";

/** The opening animation plays once per app start, long enough to be seen even when the saved login is checked fast. */
const SPLASH_MS = 1700;
let splashDone = false;

type Icon = keyof typeof Ionicons.glyphMap;

/**
 * Landing page: who the app is for, what each of them gets, why it can be trusted, and Sign in.
 * A saved login goes straight to the student's or parent's home.
 */
export default function Landing() {
  const { phase, me } = useAuth();
  const { t } = useLang();
  const [minTimeOver, setMinTimeOver] = useState(splashDone);

  useEffect(() => {
    if (splashDone) return;
    const tm = setTimeout(() => {
      splashDone = true;
      setMinTimeOver(true);
    }, SPLASH_MS);
    return () => clearTimeout(tm);
  }, []);

  if (phase === "loading" || !minTimeOver) return <Splash />;
  if (phase === "signedIn") return <Redirect href={homeHref(me)} />;

  // The features, as coloured icons orbiting a big school icon (an illustration in place of a menu).
  const orbit: { icon: Icon; tint: string; bg: string; label: string; x: number; y: number }[] = [
    { icon: "calendar", tint: "#059669", bg: "#e3f6ee", label: t("Attendance", "हाज़िरी"), x: 0, y: -1 },
    { icon: "wallet", tint: "#d97706", bg: "#fff4e0", label: t("Fees", "फ़ीस"), x: 0.87, y: -0.5 },
    { icon: "ribbon", tint: "#ea580c", bg: "#ffedd5", label: t("Results", "परिणाम"), x: 0.87, y: 0.5 },
    { icon: "book", tint: "#7c3aed", bg: "#f1eafe", label: t("Homework", "गृहकार्य"), x: 0, y: 1 },
    { icon: "megaphone", tint: "#e11d48", bg: "#fdecf0", label: t("Notices", "सूचनाएँ"), x: -0.87, y: 0.5 },
    { icon: "chatbubbles", tint: "#0891b2", bg: "#e0f5fa", label: t("Ask school", "स्कूल से पूछें"), x: -0.87, y: -0.5 },
  ];

  const trust: { icon: Icon; text: string }[] = [
    { icon: "shield-checkmark", text: t("Safe & private", "सुरक्षित") },
    { icon: "language", text: t("Hindi & English", "हिंदी व अंग्रेज़ी") },
    { icon: "people", text: t("Parents & students", "अभिभावक व विद्यार्थी") },
  ];

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.primary }} edges={["top", "bottom"]}>
      <View style={{ flex: 1 }}>
        {/* Blue top: a faint pattern of school icons behind the logo, the illustration and the headline */}
        <View style={s.hero}>
          <View style={s.pattern} pointerEvents="none">
            {PATTERN.map((p, i) => (
              <Ionicons key={i} name={p.icon} size={p.size} color="#ffffff" style={{ position: "absolute", left: `${p.x}%`, top: `${p.y}%`, opacity: 0.09, transform: [{ rotate: `${p.r}deg` }] }} />
            ))}
          </View>
          <View style={s.bubble} />
          <View style={s.bubble2} />

          <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
            <View style={s.logo}>
              <Image source={BRAND_LOGO} style={{ width: 36, height: 36 }} contentFit="contain" />
            </View>
            <Text style={[s.brand, { flex: 1 }]}>School ERP</Text>
            <LanguageMenu />
          </View>

          {/* Illustration: the school in the middle, what the app does around it */}
          <View style={s.stage}>
            <View style={s.ring} />
            <View style={s.ringInner} />
            <View style={s.core}>
              <Image source={BRAND_LOGO} style={{ width: 96, height: 96 }} contentFit="contain" />
            </View>
            {orbit.map((o) => (
              <View key={o.label} style={[s.sat, { transform: [{ translateX: o.x * RADIUS }, { translateY: o.y * RADIUS }] }]}>
                <View style={[s.satIcon, { backgroundColor: o.bg }]}>
                  <Ionicons name={o.icon} size={18} color={o.tint} />
                </View>
                <Text style={s.satText} numberOfLines={1}>{o.label}</Text>
              </View>
            ))}
          </View>

          <Text style={s.headline}>{t("School and home, on the same page.", "स्कूल और घर, अब एक साथ।")}</Text>
          <Text style={s.tag}>{t("Everything from school, right on your phone.", "स्कूल की हर जानकारी, आपके फ़ोन पर।")}</Text>
        </View>

        {/* Bottom sheet: trust line and Sign in */}
        <View style={s.sheet}>
          <View style={s.trust}>
            {trust.map((x) => (
              <View key={x.text} style={s.trustItem}>
                <Ionicons name={x.icon} size={15} color={C.teal} />
                <Text style={s.trustText} numberOfLines={1} adjustsFontSizeToFit>{x.text}</Text>
              </View>
            ))}
          </View>
          <Button title={t("Sign in", "साइन इन करें")} onPress={() => router.push("/signin")} />
          <Text style={s.small}>{t("Use the school code, login ID and password from your school.", "स्कूल से मिला स्कूल कोड, लॉगिन आईडी और पासवर्ड इस्तेमाल करें।")}</Text>
        </View>
      </View>
    </SafeAreaView>
  );
}

/** How far the feature icons sit from the centre of the illustration. */
const RADIUS = 92;

/** The faint background pattern: school things scattered over the blue (percent positions, size, tilt). */
const PATTERN: { icon: Icon; x: number; y: number; size: number; r: number }[] = [
  { icon: "pencil", x: 6, y: 18, size: 26, r: -20 },
  { icon: "book", x: 80, y: 14, size: 30, r: 15 },
  { icon: "calculator", x: 12, y: 46, size: 24, r: 10 },
  { icon: "flask", x: 86, y: 44, size: 26, r: -12 },
  { icon: "musical-notes", x: 4, y: 74, size: 24, r: 8 },
  { icon: "globe", x: 84, y: 72, size: 28, r: -6 },
  { icon: "color-palette", x: 46, y: 90, size: 22, r: 18 },
  { icon: "bulb", x: 62, y: 6, size: 22, r: -14 },
  { icon: "trophy", x: 30, y: 6, size: 20, r: 12 },
  { icon: "football", x: 70, y: 88, size: 22, r: 0 },
];

const s = StyleSheet.create({
  hero: { flex: 1, paddingHorizontal: 20, paddingTop: 12, paddingBottom: 34, overflow: "hidden" },
  pattern: { position: "absolute", left: 0, top: 0, right: 0, bottom: 0 },
  bubble: { position: "absolute", right: -80, top: -80, width: 220, height: 220, borderRadius: 110, backgroundColor: "rgba(255,255,255,0.08)" },
  bubble2: { position: "absolute", left: -60, bottom: -70, width: 180, height: 180, borderRadius: 90, backgroundColor: "rgba(242,163,58,0.14)" },
  logo: { width: 42, height: 42, borderRadius: 21, backgroundColor: C.white, alignItems: "center", justifyContent: "center" },
  brand: { color: C.white, fontSize: 18, fontWeight: "800", letterSpacing: 0.5 },
  // The illustration fills the free space and centres itself in it.
  stage: { flex: 1, minHeight: 250, alignItems: "center", justifyContent: "center" },
  ring: { position: "absolute", width: RADIUS * 2, height: RADIUS * 2, borderRadius: RADIUS, borderWidth: 1.5, borderColor: "rgba(255,255,255,0.22)", borderStyle: "dashed" },
  ringInner: { position: "absolute", width: 130, height: 130, borderRadius: 65, backgroundColor: "rgba(255,255,255,0.08)" },
  core: {
    width: 110, height: 110, borderRadius: 55, backgroundColor: C.white, alignItems: "center", justifyContent: "center",
    borderWidth: 5, borderColor: "rgba(255,255,255,0.45)", elevation: 8, shadowColor: "#04223d", shadowOpacity: 0.3, shadowRadius: 14, shadowOffset: { width: 0, height: 6 },
  },
  sat: { position: "absolute", alignItems: "center", gap: 3, width: 76 },
  satIcon: {
    width: 40, height: 40, borderRadius: 14, alignItems: "center", justifyContent: "center", borderWidth: 2, borderColor: C.white,
    elevation: 4, shadowColor: "#04223d", shadowOpacity: 0.2, shadowRadius: 6, shadowOffset: { width: 0, height: 3 },
  },
  satText: { color: C.white, fontSize: 11, fontWeight: "700", textAlign: "center" },
  headline: { color: C.white, fontSize: 23, fontWeight: "800", lineHeight: 29, textAlign: "center" },
  tag: { color: "#d8e9f7", fontSize: 14.5, lineHeight: 20, marginTop: 4, textAlign: "center" },
  sheet: { backgroundColor: C.ground, borderTopLeftRadius: 26, borderTopRightRadius: 26, marginTop: -18, paddingHorizontal: 18, paddingTop: 18, paddingBottom: 14, gap: 12 },
  trust: { flexDirection: "row", justifyContent: "space-between", gap: 6, backgroundColor: C.tealBg, borderRadius: R.md, paddingVertical: 9, paddingHorizontal: 8 },
  trustItem: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 4 },
  trustText: { flexShrink: 1, fontSize: 11.5, fontWeight: "700", color: C.teal },
  small: { textAlign: "center", color: C.muted, fontSize: 12.5, marginTop: -2 },
});
