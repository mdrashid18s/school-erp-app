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
import { ErrorBox, fmtDate, Initials, Loading, Pill } from "@/components/ui";
import { useApi } from "@/hooks/useApi";
import { useLang } from "@/i18n";
import { C } from "@/theme";

type Icon = keyof typeof Ionicons.glyphMap;

const RELATION: Record<string, [string, string]> = { father: ["Father", "पिता"], mother: ["Mother", "माता"], guardian: ["Guardian", "अभिभावक"] };
const GENDER: Record<string, [string, string]> = { male: ["Male", "पुरुष"], female: ["Female", "महिला"], other: ["Other", "अन्य"] };
const cap = (x: string) => x[0].toUpperCase() + x.slice(1);

/**
 * My Profile, laid out like the parent's: a compact card, the menu (every section), then the details as cards that
 * open and close (academic record, personal, contact, parents), and Log out last.
 */
export default function Profile() {
  const { signOut } = useAuth();
  const { t, hi } = useLang();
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
  const pick = (map: Record<string, [string, string]>, k: string | null | undefined) => (k ? (map[k] ? map[k][hi ? 1 : 0] : cap(k)) : null);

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
    <Screen title={t("My Profile", "मेरी प्रोफ़ाइल")} refreshing={q.isRefetching} onRefresh={q.refetch} right={<HelpButton label={t("Help", "मदद")} />}>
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

      {/* The menu, right at the start: every section */}
      <Link icon="grid" tint={C.primary} bg={C.primaryXlight} label={t("Dashboard", "डैशबोर्ड")} onPress={() => router.push("/(student)")} />
      <Link icon="book" tint="#7c3aed" bg="#f1eafe" label={t("Homework", "गृहकार्य")} onPress={() => router.push("/(student)/homework")} />
      {on("report_cards") && <Link icon="bar-chart" tint="#ea580c" bg="#ffedd5" label={t("Results", "परिणाम")} onPress={() => router.push("/(student)/results")} />}
      {on("timetable") && <Link icon="time" tint="#0b68b0" bg="#e6f2fb" label={t("Timetable", "समय-सारणी")} onPress={() => router.push("/(student)/timetable")} />}
      <Link icon="chatbubbles" tint="#0891b2" bg="#e0f5fa" label={t("Ask the school", "स्कूल से पूछें")} onPress={() => router.push("/queries")} />
      <Link icon="megaphone" tint="#e11d48" bg="#fdecf0" label={t("Announcements", "घोषणाएँ")} onPress={() => router.push("/notices")} />
      <Link icon="key" tint="#d97706" bg="#fff4e0" label={t("Change password", "पासवर्ड बदलें")} onPress={() => router.push("/change-password")} />

      {p && (
        <>
          <Collapse icon="ribbon" title={t("Academic record", "शैक्षणिक रिकॉर्ड")} right={<Pill text={t("Locked", "बंद")} />}>
            <Rows rows={[
              [t("Admission no.", "प्रवेश संख्या"), p.student.admission_no],
              [t("Class", "कक्षा"), p.current?.class_label],
              [t("Roll no.", "रोल नंबर"), p.current?.roll_no ? String(p.current.roll_no) : null],
              [t("Admitted on", "प्रवेश तिथि"), fmtDate(p.student.admitted_on, hi)],
            ]} />
          </Collapse>

          <Collapse icon="person" title={t("Personal details", "व्यक्तिगत जानकारी")}
            right={<EditPencil label={t("Edit", "बदलें")} onPress={() => router.push("/profile-edit?card=personal")} />}>
            <Rows rows={[
              [t("Name", "नाम"), name],
              [t("Name (Hindi)", "नाम (हिंदी)"), p.student.full_name_hi],
              [t("Date of birth", "जन्म तिथि"), fmtDate(p.student.date_of_birth, hi)],
              [t("Gender", "लिंग"), pick(GENDER, p.student.gender)],
              [t("Blood group", "ब्लड ग्रुप"), p.student.blood_group],
            ]} />
          </Collapse>

          <Collapse icon="call" title={t("Contact & address", "संपर्क और पता")}
            right={<EditPencil label={t("Edit", "बदलें")} onPress={() => router.push("/profile-edit?card=contact")} />}>
            <Rows rows={[
              [t("Mobile", "मोबाइल"), p.user.phone],
              [t("Email", "ईमेल"), p.user.email],
              [t("Home address", "घर का पता"), (p.guardians.find((g) => g.is_primary_contact) ?? p.guardians[0])?.address],
            ]} />
          </Collapse>

          <Collapse icon="people" title={`${t("Parents & guardians", "माता-पिता और अभिभावक")} · ${p.guardians.length}`} right={<Pill text={t("Locked", "बंद")} />}>
            {p.guardians.map((g, i) => (
              <View key={g.id} style={[s.row, i > 0 && s.line]}>
                <Initials name={g.full_name} size={34} />
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={s.v2} numberOfLines={1}>{g.full_name}</Text>
                  <Text style={s.k}>{pick(RELATION, g.relation)}{g.is_primary_contact ? ` · ${t("main contact", "मुख्य संपर्क")}` : ""}</Text>
                </View>
                <Ionicons name="call-outline" size={16} color={C.muted} />
                <Text style={s.v}>{g.phone}</Text>
              </View>
            ))}
            <Text style={s.note}>{t("Class, roll number and parents are kept by the school. Ask the office to change them.", "कक्षा, रोल नंबर और माता-पिता की जानकारी स्कूल रखता है। बदलवाने के लिए ऑफ़िस से कहें।")}</Text>
          </Collapse>
        </>
      )}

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

/** Help, beside the page title (opposite "My Profile"). */
function HelpButton({ label }: { label: string }) {
  return (
    <Pressable onPress={() => router.push("/help")} hitSlop={6} accessibilityRole="button" accessibilityLabel={label}
      style={({ pressed }) => [s.help, pressed && { opacity: 0.8 }]}>
      <Ionicons name="help-circle" size={18} color="#0891b2" />
      <Text style={s.helpText}>{label}</Text>
    </Pressable>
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

/** A card whose heading opens and closes it (a dropdown). */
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

function Rows({ rows }: { rows: [string, string | null | undefined][] }) {
  return (
    <>
      {rows.map(([k, v], i) => (
        <View key={k} style={[s.row, i > 0 && s.line]}>
          <Text style={s.k}>{k}</Text>
          <Text style={[s.v, { flexShrink: 1, textAlign: "right" }]}>{v || "–"}</Text>
        </View>
      ))}
    </>
  );
}

/** The website's edit pencil: opens that card's form. */
function EditPencil({ onPress, label }: { onPress: () => void; label: string }) {
  return (
    <Pressable onPress={onPress} hitSlop={10} accessibilityLabel={label} style={s.pencil}>
      <Ionicons name="pencil" size={14} color={C.primary} />
      <Text style={{ color: C.primary, fontWeight: "700", fontSize: 13 }}>{label}</Text>
    </Pressable>
  );
}

const s = StyleSheet.create({
  // A rectangle with slightly rounded corners.
  help: { flexDirection: "row", alignItems: "center", gap: 5, backgroundColor: "#e0f5fa", borderRadius: 8, borderWidth: 1, borderColor: "#bae6f0", paddingHorizontal: 12, minHeight: 36, marginTop: 2 },
  helpText: { color: "#0e7490", fontWeight: "700", fontSize: 14 },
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
