import Ionicons from "@expo/vector-icons/Ionicons";
import { router } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, StyleSheet, useWindowDimensions, View } from "react-native";
import { Pressable } from "@/components/Tap";
import { Text } from "@/components/Text";
import type { Entitlements, StudentHome, StudentProfile } from "@/api/types";
import { useAuth } from "@/auth/AuthProvider";
import { useDialog } from "@/components/Dialog";
import { Screen } from "@/components/Screen";
import { ErrorBox, Initials, Loading, Pill } from "@/components/ui";
import { useApi } from "@/hooks/useApi";
import { useLang } from "@/i18n";
import { C } from "@/theme";

type Icon = keyof typeof Ionicons.glyphMap;


/**
 * My Profile, laid out like the parent's: a compact card, the menu (every section), then the details as cards that
 * open and close (academic record, personal, contact, parents), and Log out last.
 */
export default function Profile() {
  const { signOut } = useAuth();
  const { t } = useLang();
  const confirm = useDialog();
  const q = useApi<StudentProfile>("/student/profile");
  // The session (shown here, not on the dashboard): the same cached answer the dashboard loads.
  const home = useApi<StudentHome>("/student/home");
  // The same cached answer the tab bar uses: a switched-off module's button is hidden.
  const ent = useApi<Entitlements>("/me/entitlements");
  const on = (m: string) => !ent.data || ent.data.modules.includes(m);
  const [leaving, setLeaving] = useState(false);
  const { width } = useWindowDimensions();
  if (q.isLoading) return <Loading />;
  const p = q.data;
  const name = p ? [p.student.first_name, p.student.last_name].filter(Boolean).join(" ") : "";
  // English and Hindi names on one line: a long name gets smaller letters instead of wrapping or being cut.
  // Room for the text: screen width minus the page padding (16 × 2), the card's padding (16 + 12) and the DP (48 + 12).
  const room = width - 32 - 28 - 60;
  const line = `${name}${p?.student.full_name_hi ? `  ·  ${p.student.full_name_hi}` : ""}`;
  const nameSize = Math.max(11, Math.min(17, Math.floor(room / (Math.max(line.length, 1) * 0.58))));

  const logout = async () => {
    const ok = await confirm({
      title: t("Log out?", "लॉग आउट करें?"),
      message: t("You will need your login ID and password to sign in again.", "दोबारा साइन इन करने के लिए लॉगिन आईडी और पासवर्ड चाहिए होगा।"),
      confirmText: t("Log out", "लॉग आउट"),
      tone: "danger",
      icon: "log-out-outline",
    });
    if (!ok) return;
    setLeaving(true);
    await signOut(); // the root layout then opens the landing page
  };

  return (
    <Screen title={t("My Profile", "मेरी प्रोफ़ाइल")} sub={t("Your details and settings", "आपकी जानकारी और सेटिंग")} refreshing={q.isRefetching} onRefresh={q.refetch}>
      {q.errorText && <ErrorBox message={q.errorText} onRetry={q.refetch} />}
      {p && (
        <>
          {/* Compact: the DP on the left, name, tags and class on the right */}
          <View style={s.meCard}>
            <View style={s.meAccent} />
            {/* English and Hindi names on one line, level with the DP; a long name shrinks to stay on that one line */}
            <View style={s.meTop}>
              <Initials name={name} size={48} />
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={[s.name, { fontSize: nameSize }]} numberOfLines={1}>
                  {name || "–"}
                  {p.student.full_name_hi ? <Text style={[s.hiName, { fontSize: nameSize - 1 }]}>{"  ·  "}{p.student.full_name_hi}</Text> : null}
                </Text>
                {/* Class and roll number right under the name */}
                {p.current?.class_label ? (
                  <View style={[s.meFact, { marginTop: 2 }]}>
                    <Ionicons name="school" size={12} color={C.primary} />
                    <Text style={s.meFactText} numberOfLines={1}>
                      {t("Class", "कक्षा")} {p.current.class_label}{p.current.roll_no ? ` · ${t("Roll", "रोल")} ${p.current.roll_no}` : ""}
                    </Text>
                  </View>
                ) : null}
              </View>
            </View>
            {/* Tags below, starting where the name starts */}
            <View style={[s.meBelow, { marginLeft: 48 + 12 }]}>
              <Pill text={t("Student", "विद्यार्थी")} tone="info" />
              {/* The session on the right of the card */}
              {home.data?.session ? <View style={{ marginLeft: "auto" }}><Pill text={`${t("Session", "सत्र")} ${home.data.session}`} tone="plain" /></View> : null}
            </View>
          </View>
        </>
      )}

      {/* My details (record, personal, contact, parents) on their own page first, as on the parent's profile */}
      <Link icon="person" tint="#4f46e5" bg="#eef2ff" label={t("My details", "मेरी जानकारी")} onPress={() => router.push("/(student)/my-details")} />

      {/* The menu: every section */}
      <Link icon="grid" tint={C.primary} bg={C.primaryXlight} label={t("Dashboard", "डैशबोर्ड")} onPress={() => router.push("/(student)")} />
      <Link icon="book" tint="#7c3aed" bg="#f1eafe" label={t("Homework", "गृहकार्य")} onPress={() => router.push("/(student)/homework")} />
      {on("report_cards") && <Link icon="bar-chart" tint="#ea580c" bg="#ffedd5" label={t("Results", "परिणाम")} onPress={() => router.push("/(student)/results")} />}
      {on("timetable") && <Link icon="time" tint="#0b68b0" bg="#e6f2fb" label={t("Timetable", "समय-सारणी")} onPress={() => router.push("/(student)/timetable")} />}
      <Link icon="chatbubbles" tint="#0891b2" bg="#e0f5fa" label={t("Ask the school", "स्कूल से पूछें")} onPress={() => router.push("/queries")} />
      <Link icon="megaphone" tint="#e11d48" bg="#fdecf0" label={t("Announcements", "घोषणाएँ")} onPress={() => router.push("/(student)/notices")} />
      <Link icon="key" tint="#d97706" bg="#fff4e0" label={t("Change password", "पासवर्ड बदलें")} onPress={() => router.push("/change-password")} />

      {/* Log out, always last */}
      <Pressable
        onPress={() => void logout()}
        disabled={leaving}
        accessibilityRole="button"
        accessibilityLabel={t("Log out", "लॉग आउट")}
        style={({ pressed }) => [s.logout, pressed && { backgroundColor: "#f9dcd9" }, leaving && { opacity: 0.6 }]}
      >
        <View style={s.logoutIcon}>
          {leaving ? <ActivityIndicator size="small" color={C.red} /> : <Ionicons name="log-out-outline" size={20} color={C.red} />}
        </View>
        <Text style={s.logoutText}>{leaving ? t("Logging out…", "लॉग आउट हो रहा है…") : t("Log out", "लॉग आउट")}</Text>
      </Pressable>
    </Screen>
  );
}

/** One menu button: a plain row with its icon and a chevron (as on the parent's profile). */
function Link({ icon, tint, bg, label, onPress }: { icon: Icon; tint: string; bg: string; label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={s.link} accessibilityRole="button">
      <View style={[s.linkIcon, { backgroundColor: bg }]}><Ionicons name={icon} size={18} color={tint} /></View>
      <Text style={{ flex: 1, color: C.ink, fontWeight: "700", fontSize: 15 }}>{label}</Text>
      <Ionicons name="chevron-forward" size={18} color={C.muted} />
    </Pressable>
  );
}

const s = StyleSheet.create({
  meCard: {
    gap: 8, backgroundColor: C.white, borderRadius: 16, borderWidth: 1, borderColor: C.line,
    paddingVertical: 14, paddingLeft: 16, paddingRight: 12, overflow: "hidden",
  },
  meAccent: { position: "absolute", left: 0, top: 0, bottom: 0, width: 4, backgroundColor: C.primary },
  meTop: { flexDirection: "row", alignItems: "center", gap: 12 },
  meBelow: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", columnGap: 10, rowGap: 6 },
  meFact: { flexDirection: "row", alignItems: "center", gap: 4 },
  meFactText: { flexShrink: 1, fontSize: 12.5, color: C.muted, fontWeight: "600" },
  name: { fontSize: 17, fontWeight: "800", color: C.ink },
  hiName: { fontSize: 15, fontWeight: "600", color: C.primaryDark },
  row: { flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 12 },
  line: { borderTopWidth: 1, borderTopColor: C.line },
  k: { flex: 1, color: C.muted, fontSize: 14 },
  v: { color: C.ink, fontSize: 15, fontWeight: "600" },
  v2: { color: C.ink, fontSize: 15, fontWeight: "700" },
  note: { color: C.muted, fontSize: 13, paddingVertical: 8 },
  link: { flexDirection: "row", alignItems: "center", gap: 12, backgroundColor: C.white, borderRadius: 16, borderWidth: 1, borderColor: C.line, padding: 14 },
  linkIcon: { width: 34, height: 34, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  pencil: { flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999, backgroundColor: C.primaryXlight },
  collapse: { backgroundColor: C.white, borderRadius: 16, borderWidth: 1, borderColor: C.line, overflow: "hidden" },
  collapseHead: { flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 14, paddingVertical: 13 },
  collapseTitle: { flex: 1, fontSize: 16, fontWeight: "800", color: C.ink },
  collapseBody: { paddingHorizontal: 14, paddingBottom: 10, borderTopWidth: 1, borderTopColor: C.line, paddingTop: 8 },
  logout: {
    flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10, minHeight: 52, marginTop: 6,
    backgroundColor: C.redBg, borderRadius: 14, borderWidth: 1, borderColor: "#f3c9c6",
  },
  logoutIcon: { width: 32, height: 32, borderRadius: 10, alignItems: "center", justifyContent: "center", backgroundColor: C.white },
  logoutText: { color: C.red, fontWeight: "800", fontSize: 16 },
});
