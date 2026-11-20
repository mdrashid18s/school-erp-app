import Ionicons from "@expo/vector-icons/Ionicons";
import { router } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { Pressable } from "@/components/Tap";
import type { Entitlements, ParentHome } from "@/api/types";
import { useAuth } from "@/auth/AuthProvider";
import { useDialog } from "@/components/Dialog";
import { Screen } from "@/components/Screen";
import { Text } from "@/components/Text";
import { Initials, Pill } from "@/components/ui";
import { useApi } from "@/hooks/useApi";
import { useLang } from "@/i18n";
import { C } from "@/theme";

type Icon = keyof typeof Ionicons.glyphMap;

/**
 * The parent's My Profile: a compact card, My details (me, the other parent and my children, on their own pages),
 * the menu of every section, and Log out.
 */
export default function ParentProfile() {
  const { me, signOut, refresh } = useAuth();
  const { t } = useLang();
  const confirm = useDialog();
  // The session (shown here, not on the dashboard): the same cached answer the dashboard loads.
  const home = useApi<ParentHome>("/parent/home");
  // The same cached answer the tab bar uses: a switched-off module's button is hidden.
  const ent = useApi<Entitlements>("/me/entitlements");
  const on = (m: string) => !ent.data || ent.data.modules.includes(m);
  const [leaving, setLeaving] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const p = me?.profile;

  const reload = async () => {
    setRefreshing(true);
    await Promise.all([refresh(), home.refetch()]);
    setRefreshing(false);
  };

  const logout = async () => {
    const ok = await confirm({
      title: t("Log out?", "लॉग आउट करें?"),
      message: t("You will need your mobile number and password to sign in again.", "दोबारा साइन इन करने के लिए मोबाइल नंबर और पासवर्ड चाहिए होगा।"),
      confirmText: t("Log out", "लॉग आउट"),
      tone: "danger",
      icon: "log-out-outline",
    });
    if (!ok) return;
    setLeaving(true);
    await signOut(); // the root layout then opens the landing page
  };

  return (
    <Screen title={t("My Profile", "मेरी प्रोफ़ाइल")} sub={t("Your details and settings", "आपकी जानकारी और सेटिंग")} refreshing={refreshing} onRefresh={() => void reload()}>
      {/* Me, with the school and the session */}
      {/* Compact: the DP on the left, name, tags and phone on the right */}
      <View style={s.meCard}>
        <View style={s.meAccent} />
        {/* The name sits level with the centre of the DP (as on the dashboard) */}
        <View style={s.meTop}>
          <Initials name={p?.name ?? ""} size={44} />
          {/* English and Hindi names on one line */}
          <Text style={[s.name, { flex: 1 }]} numberOfLines={1}>
            {p?.name || "–"}
            {p?.full_name_hi ? <Text style={s.hiName}>{"  ·  "}{p.full_name_hi}</Text> : null}
          </Text>
        </View>
        {/* Tags and phone below, in from the card's edge */}
        <View style={s.meBelow}>
          <Pill text={t("Parent", "अभिभावक")} tone="info" />
          {home.data?.session ? <Pill text={`${t("Session", "सत्र")} ${home.data.session}`} tone="plain" /> : null}
          {p?.phone ?? me?.phone ? (
            <View style={s.meFact}>
              <Ionicons name="call" size={12} color={C.primary} />
              <Text style={s.meFactText} numberOfLines={1}>{p?.phone ?? me?.phone}</Text>
            </View>
          ) : null}
        </View>
      </View>

      {/* My details (me, the other parent and my children) first, above the menu */}
      <Link icon="person" tint="#4f46e5" bg="#eef2ff" label={t("My details", "मेरी जानकारी")} onPress={() => router.push("/(parent)/my-details")} />

      {/* The menu: every section of the parent portal (a switched-off module's is hidden), then the rest */}
      <Link icon="grid" tint={C.primary} bg={C.primaryXlight} label={t("Dashboard", "डैशबोर्ड")} onPress={() => router.push("/(parent)")} />
      {on("attendance") && <Link icon="calendar" tint="#059669" bg="#e3f6ee" label={t("Attendance", "उपस्थिति")} onPress={() => router.push("/(parent)/attendance")} />}
      {on("fees") && <Link icon="wallet" tint="#d97706" bg="#fff4e0" label={t("Fees", "फ़ीस")} onPress={() => router.push("/(parent)/fees")} />}
      {on("report_cards") && <Link icon="bar-chart" tint="#ea580c" bg="#ffedd5" label={t("Results", "परिणाम")} onPress={() => router.push("/(parent)/results")} />}
      <Link icon="book" tint="#7c3aed" bg="#f1eafe" label={t("Homework", "गृहकार्य")} onPress={() => router.push("/(parent)/homework")} />
      <Link icon="chatbubbles" tint="#0891b2" bg="#e0f5fa" label={t("Ask the school", "स्कूल से पूछें")} onPress={() => router.push("/queries")} />
      <Link icon="megaphone" tint="#e11d48" bg="#fdecf0" label={t("Announcements", "घोषणाएँ")} onPress={() => router.push("/(parent)/notices")} />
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

/** One menu button at the start of the profile: a plain row with its icon and a chevron. */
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
  meBelow: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", columnGap: 16, rowGap: 6, marginLeft: 24 },
  meFact: { flexDirection: "row", alignItems: "center", gap: 4 },
  meFactText: { flexShrink: 1, fontSize: 12.5, color: C.muted, fontWeight: "600" },
  name: { fontSize: 17, fontWeight: "800", color: C.ink },
  hiName: { fontSize: 15, fontWeight: "600", color: C.muted },
  logout: {
    flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10, minHeight: 52, marginTop: 6,
    backgroundColor: C.redBg, borderRadius: 14, borderWidth: 1, borderColor: "#f3c9c6",
  },
  logoutIcon: { width: 32, height: 32, borderRadius: 10, alignItems: "center", justifyContent: "center", backgroundColor: C.white },
  logoutText: { color: C.red, fontWeight: "800", fontSize: 16 },
  collapse: { backgroundColor: C.white, borderRadius: 16, borderWidth: 1, borderColor: C.line, overflow: "hidden" },
  collapseHead: { flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 14, paddingVertical: 13 },
  collapseTitle: { flex: 1, fontSize: 16, fontWeight: "800", color: C.ink },
  collapseBody: { paddingHorizontal: 14, paddingBottom: 10, borderTopWidth: 1, borderTopColor: C.line, paddingTop: 8 },
  row: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 12 },
  line: { borderTopWidth: 1, borderTopColor: C.line },
  k: { flex: 1, color: C.muted, fontSize: 14 },
  v: { color: C.ink, fontSize: 15, fontWeight: "600" },
  help: { color: C.muted, fontSize: 13, marginTop: -6 },
  kidName: { fontSize: 17, fontWeight: "800", color: C.ink },
  kidMeta: { fontSize: 13, color: C.muted, marginTop: 1 },
  viewing: { flexDirection: "row", alignItems: "center", gap: 6, justifyContent: "center", backgroundColor: C.primaryXlight, borderRadius: 10, minHeight: 40 },
  add: { flexDirection: "row", alignItems: "center", gap: 4, backgroundColor: C.primary, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 7 },
  pencil: { flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999, backgroundColor: C.primaryXlight },
  link: { flexDirection: "row", alignItems: "center", gap: 12, backgroundColor: C.white, borderRadius: 16, borderWidth: 1, borderColor: C.line, padding: 14 },
  linkIcon: { width: 34, height: 34, borderRadius: 10, alignItems: "center", justifyContent: "center" },
});
