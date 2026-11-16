import Ionicons from "@expo/vector-icons/Ionicons";
import { router } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Text } from "@/components/Text";
import type { StudentProfile } from "@/api/types";
import { useAuth } from "@/auth/AuthProvider";
import { useDialog } from "@/components/Dialog";
import { Screen, Section } from "@/components/Screen";
import { Button, Card, ErrorBox, fmtDate, Initials, Loading, Pill } from "@/components/ui";
import { useApi } from "@/hooks/useApi";
import { useLang } from "@/i18n";
import { C } from "@/theme";

const RELATION: Record<string, [string, string]> = { father: ["Father", "पिता"], mother: ["Mother", "माता"], guardian: ["Guardian", "अभिभावक"] };
const GENDER: Record<string, [string, string]> = { male: ["Male", "पुरुष"], female: ["Female", "महिला"], other: ["Other", "अन्य"] };
const cap = (x: string) => x[0].toUpperCase() + x.slice(1);

/** My Profile: the student's details (read-only here, as on the website's locked cards), parents, and Log out. */
export default function Profile() {
  const { signOut, school } = useAuth();
  const { t, hi } = useLang();
  const confirm = useDialog();
  const q = useApi<StudentProfile>("/student/profile");
  const [leaving, setLeaving] = useState(false);
  if (q.isLoading) return <Loading />;
  const p = q.data;
  const name = p ? [p.student.first_name, p.student.last_name].filter(Boolean).join(" ") : "";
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
    <Screen title={t("My Profile", "मेरी प्रोफ़ाइल")} refreshing={q.isRefetching} onRefresh={q.refetch}>
      {q.errorText && <ErrorBox message={q.errorText} onRetry={q.refetch} />}
      {p && (
        <>
          <Card style={{ alignItems: "center", paddingVertical: 22 }}>
            <Initials name={name} size={72} />
            <Text style={s.name}>{name}</Text>
            {p.student.full_name_hi ? <Text style={s.hi}>{p.student.full_name_hi}</Text> : null}
            <Text style={s.school}>{school?.name}</Text>
          </Card>

          <Section title={t("Academic record", "शैक्षणिक रिकॉर्ड")} right={<Pill text={t("Locked", "बंद")} />} />
          <InfoCard rows={[
            [t("Admission no.", "प्रवेश संख्या"), p.student.admission_no],
            [t("Class", "कक्षा"), p.current?.class_label],
            [t("Roll no.", "रोल नंबर"), p.current?.roll_no ? String(p.current.roll_no) : null],
            [t("Admitted on", "प्रवेश तिथि"), fmtDate(p.student.admitted_on, hi)],
          ]} />

          <Section title={t("Personal details", "व्यक्तिगत जानकारी")} right={<EditPencil label={t("Edit", "बदलें")} onPress={() => router.push("/profile-edit?card=personal")} />} />
          <InfoCard rows={[
            [t("Name", "नाम"), name],
            [t("Name (Hindi)", "नाम (हिंदी)"), p.student.full_name_hi],
            [t("Date of birth", "जन्म तिथि"), fmtDate(p.student.date_of_birth, hi)],
            [t("Gender", "लिंग"), pick(GENDER, p.student.gender)],
            [t("Blood group", "ब्लड ग्रुप"), p.student.blood_group],
          ]} />

          <Section title={t("Contact & address", "संपर्क और पता")} right={<EditPencil label={t("Edit", "बदलें")} onPress={() => router.push("/profile-edit?card=contact")} />} />
          <InfoCard rows={[
            [t("Mobile", "मोबाइल"), p.user.phone],
            [t("Email", "ईमेल"), p.user.email],
            [t("Home address", "घर का पता"), (p.guardians.find((g) => g.is_primary_contact) ?? p.guardians[0])?.address],
          ]} />
          <Section title={t("Parents & guardians", "माता-पिता और अभिभावक")} right={<Pill text={t("Locked", "बंद")} />} />
          <Card style={{ paddingVertical: 4 }}>
            {p.guardians.map((g, i) => (
              <View key={g.id} style={[s.row, i > 0 && s.line]}>
                <View style={{ flex: 1 }}>
                  <Text style={s.v2}>{g.full_name}</Text>
                  <Text style={s.k}>{pick(RELATION, g.relation)}{g.is_primary_contact ? ` · ${t("main contact", "मुख्य संपर्क")}` : ""}</Text>
                </View>
                <Ionicons name="call-outline" size={18} color={C.muted} />
                <Text style={s.v}>{g.phone}</Text>
              </View>
            ))}
          </Card>
          <Text style={s.note}>{t("Class, roll number and parents are kept by the school. Ask the office to change them.", "कक्षा, रोल नंबर और माता-पिता की जानकारी स्कूल रखता है। बदलवाने के लिए ऑफ़िस से कहें।")}</Text>
        </>
      )}

      <Pressable onPress={() => router.push("/queries")} style={s.link}>
        <View style={[s.linkIcon, { backgroundColor: "#e0f5fa" }]}><Ionicons name="chatbubbles" size={18} color="#0891b2" /></View>
        <Text style={{ flex: 1, color: C.ink, fontWeight: "700", fontSize: 15 }}>{t("Ask the school", "स्कूल से पूछें")}</Text>
        <Ionicons name="chevron-forward" size={18} color={C.muted} />
      </Pressable>
      <Pressable onPress={() => router.push("/notices")} style={s.link}>
        <View style={[s.linkIcon, { backgroundColor: "#fdecf0" }]}><Ionicons name="megaphone" size={18} color="#e11d48" /></View>
        <Text style={{ flex: 1, color: C.ink, fontWeight: "700", fontSize: 15 }}>{t("Announcements", "घोषणाएँ")}</Text>
        <Ionicons name="chevron-forward" size={18} color={C.muted} />
      </Pressable>
      <Pressable onPress={() => router.push("/change-password")} style={s.link}>
        <View style={[s.linkIcon, { backgroundColor: "#fff4e0" }]}><Ionicons name="key" size={18} color="#d97706" /></View>
        <Text style={{ flex: 1, color: C.ink, fontWeight: "700", fontSize: 15 }}>{t("Change password", "पासवर्ड बदलें")}</Text>
        <Ionicons name="chevron-forward" size={18} color={C.muted} />
      </Pressable>
      <Button title={t("Log out", "लॉग आउट")} tone="ghost" onPress={() => void logout()} busy={leaving} style={{ borderColor: "#f3c9c6" }} />
    </Screen>
  );
}

const s = StyleSheet.create({
  name: { fontSize: 22, fontWeight: "800", color: C.ink, marginTop: 12 },
  hi: { fontSize: 16, color: C.muted, marginTop: 2 },
  school: { fontSize: 14, color: C.primary, fontWeight: "600", marginTop: 6 },
  row: { flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 12 },
  line: { borderTopWidth: 1, borderTopColor: C.line },
  k: { flex: 1, color: C.muted, fontSize: 14 },
  v: { color: C.ink, fontSize: 15, fontWeight: "600" },
  v2: { color: C.ink, fontSize: 15, fontWeight: "700" },
  note: { color: C.muted, fontSize: 13, textAlign: "center" },
  link: { flexDirection: "row", alignItems: "center", gap: 12, backgroundColor: C.white, borderRadius: 16, borderWidth: 1, borderColor: C.line, padding: 14, marginTop: 6 },
  linkIcon: { width: 34, height: 34, borderRadius: 10, alignItems: "center", justifyContent: "center" },
});

function InfoCard({ rows }: { rows: [string, string | null | undefined][] }) {
  return (
    <Card style={{ paddingVertical: 4 }}>
      {rows.map(([k, v], i) => (
        <View key={k} style={[s.row, i > 0 && s.line]}>
          <Text style={s.k}>{k}</Text>
          <Text style={[s.v, { flexShrink: 1, textAlign: "right" }]}>{v || "–"}</Text>
        </View>
      ))}
    </Card>
  );
}

/** The website's edit pencil: opens that card's form. */
function EditPencil({ onPress, label }: { onPress: () => void; label: string }) {
  return (
    <Pressable onPress={onPress} hitSlop={10} accessibilityLabel={label} style={{ flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999, backgroundColor: C.primaryXlight }}>
      <Ionicons name="pencil" size={14} color={C.primary} />
      <Text style={{ color: C.primary, fontWeight: "700", fontSize: 13 }}>{label}</Text>
    </Pressable>
  );
}
