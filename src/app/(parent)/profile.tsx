import Ionicons from "@expo/vector-icons/Ionicons";
import { router } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { Pressable } from "@/components/Tap";
import type { Entitlements, Guardian, ParentHome } from "@/api/types";
import { useAuth } from "@/auth/AuthProvider";
import { useDialog } from "@/components/Dialog";
import { Screen } from "@/components/Screen";
import { Text } from "@/components/Text";
import { Button, ErrorBox, Initials, Pill } from "@/components/ui";
import { relationLabel, shortName } from "@/format";
import { useApi } from "@/hooks/useApi";
import { useLang } from "@/i18n";
import { kidClass, useChild } from "@/parent/ChildProvider";
import { C } from "@/theme";

type Icon = keyof typeof Ionicons.glyphMap;

/** The parent's My Profile (the website's ParentProfile): their details, their children (switch / edit name), the parents, and Log out. */
export default function ParentProfile() {
  const { me, signOut, refresh } = useAuth();
  const { kids, current, choose } = useChild();
  const { t, hi } = useLang();
  const confirm = useDialog();
  const parents = useApi<{ guardians: Guardian[]; max_per_child: number }>("/parent/guardians");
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
    await Promise.all([refresh(), parents.refetch()]);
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

  const switchTo = async (id: string, name: string) => {
    if (id === current?.id) return;
    const ok = await confirm({
      title: t(`Show ${name}'s school day?`, `${name} की जानकारी दिखाएँ?`),
      message: t("Every page will show this child until you switch again.", "जब तक आप फिर न बदलें, हर पेज इसी बच्चे की जानकारी दिखाएगा।"),
      confirmText: t("Switch", "बदलें"),
      icon: "swap-horizontal",
    });
    if (ok) choose(id);
  };

  const full = parents.data && kids.length > 0 && parents.data.guardians.length >= parents.data.max_per_child;

  return (
    <Screen title={t("My Profile", "मेरी प्रोफ़ाइल")} refreshing={refreshing} onRefresh={() => void reload()} right={<HelpButton label={t("Help", "मदद")} />}>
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

      {/* The menu, right at the start */}
      {/* Every section of the parent portal (a switched-off module's is hidden), then the rest */}
      <Link icon="grid" tint={C.primary} bg={C.primaryXlight} label={t("Dashboard", "डैशबोर्ड")} onPress={() => router.push("/(parent)")} />
      {on("attendance") && <Link icon="calendar" tint="#059669" bg="#e3f6ee" label={t("Attendance", "उपस्थिति")} onPress={() => router.push("/(parent)/attendance")} />}
      {on("fees") && <Link icon="wallet" tint="#d97706" bg="#fff4e0" label={t("Fees", "फ़ीस")} onPress={() => router.push("/(parent)/fees")} />}
      {on("report_cards") && <Link icon="bar-chart" tint="#ea580c" bg="#ffedd5" label={t("Results", "परिणाम")} onPress={() => router.push("/(parent)/results")} />}
      <Link icon="book" tint="#7c3aed" bg="#f1eafe" label={t("Homework", "गृहकार्य")} onPress={() => router.push("/(parent)/homework")} />
      <Link icon="chatbubbles" tint="#0891b2" bg="#e0f5fa" label={t("Ask the school", "स्कूल से पूछें")} onPress={() => router.push("/queries")} />
      <Link icon="megaphone" tint="#e11d48" bg="#fdecf0" label={t("Announcements", "घोषणाएँ")} onPress={() => router.push("/notices")} />
      <Link icon="key" tint="#d97706" bg="#fff4e0" label={t("Change password", "पासवर्ड बदलें")} onPress={() => router.push("/change-password")} />

      <Collapse icon="person" title={t("My details", "मेरी जानकारी")}
        right={<EditPencil label={t("Edit", "बदलें")} onPress={() => router.push("/parent-edit")} />}>
        {([
          [t("Full name", "पूरा नाम"), p?.name],
          [t("Name (Hindi)", "नाम (हिंदी)"), p?.full_name_hi],
          [t("Mobile (login)", "मोबाइल (लॉगिन)"), p?.phone ?? me?.phone],
          ["WhatsApp", p?.whatsapp],
          [t("Email", "ईमेल"), p?.email],
          [t("Occupation", "व्यवसाय"), p?.occupation],
          [t("Address", "पता"), p?.address],
        ] as [string, string | null | undefined][]).map(([k, v], i) => (
          <View key={k} style={[s.row, i > 0 && s.line]}>
            <Text style={s.k}>{k}</Text>
            <Text style={[s.v, { flexShrink: 1, textAlign: "right" }]}>{v || "–"}</Text>
          </View>
        ))}
      </Collapse>

      <Collapse icon="school" title={`${t("My children", "मेरे बच्चे")} · ${kids.length}`}>
      {kids.length > 1 && <Text style={[s.help, { marginTop: 0, marginBottom: 8 }]}>{t("Tap Switch on a child to see their school day; every page then shows that child.", "जिस बच्चे की जानकारी देखनी है, उस पर ‘बदलें’ दबाएँ। सभी पेज उसी बच्चे के लिए खुलेंगे।")}</Text>}
      {kids.map((k, idx) => {
        const on = k.id === current?.id;
        return (
          <View key={k.id} style={[{ gap: 10, paddingVertical: 12 }, idx > 0 && s.line]}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
              <Initials name={k.name} size={48} />
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={s.kidName} numberOfLines={1}>{k.name}</Text>
                {k.full_name_hi ? <Text style={s.kidMeta} numberOfLines={1}>{k.full_name_hi}</Text> : null}
                <Text style={s.kidMeta}>
                  {[kidClass(k, hi), k.roll_no ? `${t("Roll no.", "रोल नं.")} ${k.roll_no}` : "", `${t("Adm.", "प्रवेश")} ${k.admission_no}`].filter(Boolean).join(" · ")}
                </Text>
                {k.relation ? <Text style={s.kidMeta}>{t("You are", "आप")}: {relationLabel(k.relation, hi)}</Text> : null}
              </View>
              <EditPencil label={t("Name", "नाम")} onPress={() => router.push({ pathname: "/child-edit", params: { id: k.id } })} />
            </View>
            {on ? (
              <View style={s.viewing}><Ionicons name="eye" size={15} color={C.primaryDark} /><Text style={{ color: C.primaryDark, fontWeight: "700" }}>{t("Viewing now", "अभी देख रहे हैं")}</Text></View>
            ) : (
              <Button title={t("Switch to this child", "इस बच्चे पर बदलें")} tone="ghost" onPress={() => void switchTo(k.id, shortName(k.name, k.first_name))} style={{ minHeight: 44 }} />
            )}
          </View>
        );
      })}
      </Collapse>

      <Collapse
        icon="people"
        title={`${t("Parents", "माता-पिता")}${parents.data ? ` · ${parents.data.guardians.length}` : ""}`}
        right={!full ? (
          <Pressable onPress={() => router.push("/parent-add")} hitSlop={8} style={s.add} accessibilityRole="button">
            <Ionicons name="add" size={16} color={C.white} />
            <Text style={{ color: C.white, fontWeight: "700", fontSize: 13 }}>{t("Add", "जोड़ें")}</Text>
          </Pressable>
        ) : undefined}
      >
        <Text style={[s.help, { marginTop: 0, marginBottom: 4 }]}>{t("The primary contact is who the school reaches first.", "मुख्य संपर्क को स्कूल के संदेश और सूचनाएँ सबसे पहले मिलती हैं।")}</Text>
        {parents.errorText && <ErrorBox message={parents.errorText} onRetry={parents.refetch} />}
        {(parents.data?.guardians ?? []).map((g, i) => (
          <View key={g.id} style={[s.row, i > 0 && s.line]}>
            <Initials name={g.name} size={36} />
            <View style={{ flex: 1 }}>
              <Text style={s.v}>{g.name}{g.is_me ? ` (${t("You", "आप")})` : ""}</Text>
              <Text style={s.kidMeta}>{relationLabel(g.relation, hi)} · {g.phone}</Text>
            </View>
            {g.is_primary && <Pill text={`★ ${t("Primary", "मुख्य")}`} tone="due" />}
          </View>
        ))}
        {full && <Text style={[s.help, { paddingVertical: 8, marginTop: 0 }]}>{t("Both parents are added. To change one, ask the school office.", "दोनों अभिभावक जुड़े हैं। बदलने के लिए स्कूल ऑफ़िस से कहें।")}</Text>}
      </Collapse>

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
/** Help, beside the page title (opposite "My Profile"). */
function HelpButton({ label }: { label: string }) {
  return (
    <Pressable onPress={() => router.push("/help")} hitSlop={6} accessibilityRole="button" accessibilityLabel={label}
      style={({ pressed }) => [s.helpBtn, pressed && { opacity: 0.8 }]}>
      <Ionicons name="help-circle" size={18} color="#0891b2" />
      <Text style={s.helpBtnText}>{label}</Text>
    </Pressable>
  );
}

function Link({ icon, tint, bg, label, onPress }: { icon: Icon; tint: string; bg: string; label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={s.link} accessibilityRole="button">
      <View style={[s.linkIcon, { backgroundColor: bg }]}><Ionicons name={icon} size={18} color={tint} /></View>
      <Text style={{ flex: 1, color: C.ink, fontWeight: "700", fontSize: 15 }}>{label}</Text>
      <Ionicons name="chevron-forward" size={18} color={C.muted} />
    </Pressable>
  );
}

/** A card whose heading opens and closes it (a dropdown): My details, My children, Parents. */
function Collapse({ icon, title, right, children }: { icon: Icon; title: string; right?: React.ReactNode; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <View style={s.collapse}>
      <Pressable onPress={() => setOpen((o) => !o)} accessibilityRole="button" accessibilityState={{ expanded: open }}
        style={({ pressed }) => [s.collapseHead, pressed && { backgroundColor: C.wash }]}>
        <View style={[s.linkIcon, { backgroundColor: C.primaryXlight }]}><Ionicons name={icon} size={17} color={C.primary} /></View>
        <Text style={s.collapseTitle} numberOfLines={1}>{title}</Text>
        {open && right}
        <Ionicons name={open ? "chevron-up" : "chevron-down"} size={20} color={C.muted} />
      </Pressable>
      {open && <View style={s.collapseBody}>{children}</View>}
    </View>
  );
}

function EditPencil({ onPress, label }: { onPress: () => void; label: string }) {
  return (
    <Pressable onPress={onPress} hitSlop={10} accessibilityRole="button" accessibilityLabel={label} style={s.pencil}>
      <Ionicons name="pencil" size={14} color={C.primary} />
      <Text style={{ color: C.primary, fontWeight: "700", fontSize: 13 }}>{label}</Text>
    </Pressable>
  );
}

const s = StyleSheet.create({
  // A rectangle with slightly rounded corners.
  helpBtn: { flexDirection: "row", alignItems: "center", gap: 5, backgroundColor: "#e0f5fa", borderRadius: 8, borderWidth: 1, borderColor: "#bae6f0", paddingHorizontal: 12, minHeight: 36, marginTop: 2 },
  helpBtnText: { color: "#0e7490", fontWeight: "700", fontSize: 14 },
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
