import Ionicons from "@expo/vector-icons/Ionicons";
import { router } from "expo-router";
import { StyleSheet, View } from "react-native";
import type { StudentProfile } from "@/api/types";
import { Screen } from "@/components/Screen";
import { Pressable } from "@/components/Tap";
import { Text } from "@/components/Text";
import { ErrorBox, fmtDate, Loading } from "@/components/ui";
import { useApi } from "@/hooks/useApi";
import { useLang } from "@/i18n";
import { C } from "@/theme";

const RELATION: Record<string, [string, string]> = { father: ["Father", "पिता"], mother: ["Mother", "माता"], guardian: ["Guardian", "अभिभावक"] };
const GENDER: Record<string, [string, string]> = { male: ["Male", "पुरुष"], female: ["Female", "महिला"], other: ["Other", "अन्य"] };
const cap = (x: string) => x[0].toUpperCase() + x.slice(1);

type Kind = "star" | "person" | "wide";
type Row = [string, string | null | undefined, Kind?];

/**
 * Student details (opened from My Profile), laid out like the parent's Parent details: each part is one card of rows,
 * Edit (no box) at the card's top right, the address on one short row, and the parents as Primary / Secondary.
 */
export default function StudentDetails() {
  const { t, hi } = useLang();
  const q = useApi<StudentProfile>("/student/profile");
  if (q.isLoading) return <Loading />;
  const p = q.data;
  const pick = (map: Record<string, [string, string]>, k: string | null | undefined) => (k ? (map[k] ? map[k][hi ? 1 : 0] : cap(k)) : null);
  const name = p ? [p.student.first_name, p.student.last_name].filter(Boolean).join(" ") : "";
  // Father first and mother second (as on the parent's page), so the mother's number is the secondary one.
  const order = (r: string) => (r === "father" ? 0 : r === "mother" ? 2 : 1);
  const parents = p ? [...p.guardians].sort((a, b) => order(a.relation) - order(b.relation) || Number(b.is_primary_contact) - Number(a.is_primary_contact)) : [];
  const who = (g?: (typeof parents)[number]) => (g ? [g.full_name, pick(RELATION, g.relation)].filter(Boolean).join(" · ") : null);
  const address = (p?.guardians.find((g) => g.is_primary_contact) ?? p?.guardians[0])?.address;

  return (
    <Screen title={t("Student details", "विद्यार्थी की जानकारी")} sub={t("Your school record, details and parents", "आपका स्कूल रिकॉर्ड, जानकारी और माता-पिता")}
      refreshing={q.isRefetching} onRefresh={() => void q.refetch()}>
      {q.errorText && <ErrorBox message={q.errorText} onRetry={q.refetch} />}
      {p && (
        <>
          <Card title={t("Academic record", "शैक्षणिक रिकॉर्ड")} rows={[
            [t("Admission no.", "प्रवेश संख्या"), p.student.admission_no],
            [t("Class", "कक्षा"), p.current?.class_label],
            [t("Roll no.", "रोल नंबर"), p.current?.roll_no ? String(p.current.roll_no) : null],
            [t("Admitted on", "प्रवेश तिथि"), fmtDate(p.student.admitted_on, hi)],
          ]} />

          <Card title={t("Personal details", "व्यक्तिगत जानकारी")} onEdit={() => router.push("/profile-edit?card=personal")} rows={[
            [t("Name", "नाम"), name],
            [t("Name (Hindi)", "नाम (हिंदी)"), p.student.full_name_hi],
            [t("Date of birth", "जन्म तिथि"), fmtDate(p.student.date_of_birth, hi)],
            [t("Gender", "लिंग"), pick(GENDER, p.student.gender)],
            [t("Blood group", "ब्लड ग्रुप"), p.student.blood_group],
          ]} />

          <Card title={t("Contact & address", "संपर्क और पता")} onEdit={() => router.push("/profile-edit?card=contact")} rows={[
            [t("Mobile", "मोबाइल"), p.user.phone],
            [t("Email", "ईमेल"), p.user.email],
            [t("Address", "पता"), address, "wide"],
          ]} />

          <Card title={t("Parents", "माता-पिता")} rows={[
            [t("Primary parent", "मुख्य अभिभावक"), who(parents[0]), "star"],
            [t("Primary number", "मुख्य नंबर"), parents[0]?.phone],
            [t("Secondary parent", "दूसरे अभिभावक"), who(parents[1]), "person"],
            [t("Secondary number", "दूसरा नंबर"), parents[1]?.phone],
          ]} />
          <Text style={s.note}>{t("Class, roll number and parents are kept by the school. Ask the office to change them.", "कक्षा, रोल नंबर और माता-पिता की जानकारी स्कूल रखता है। बदलवाने के लिए ऑफ़िस से कहें।")}</Text>
        </>
      )}
    </Screen>
  );
}

/** One card: its name and Edit (no box) on the top line, then the rows (label left, value right). */
function Card({ title, rows, onEdit }: { title: string; rows: Row[]; onEdit?: () => void }) {
  const { t } = useLang();
  return (
    <View style={s.card}>
      <View style={s.head}>
        <Text style={s.title}>{title}</Text>
        {onEdit && (
          <Pressable onPress={onEdit} hitSlop={10} accessibilityRole="button" accessibilityLabel={`${t("Edit", "बदलें")} ${title}`} style={s.pencil}>
            <Ionicons name="pencil" size={14} color={C.primary} />
            <Text style={{ color: C.primary, fontWeight: "700", fontSize: 13 }}>{t("Edit", "बदलें")}</Text>
          </Pressable>
        )}
      </View>
      {rows.map(([k, v, kind]) => {
        const wide = kind === "wide";
        const icon = kind === "star" || kind === "person" ? kind : null;
        return (
          <View key={k} style={[s.row, s.line, wide && { paddingVertical: 8 }]}>
            <Text style={[s.k, wide && { flex: 0 }]}>{k}</Text>
            {/* A long value (the address) uses the room after its word, at most two lines, still on the right */}
            <Text style={[s.v, wide && s.wideV]} numberOfLines={2}>{v || "–"}</Text>
            {icon && <Ionicons name={icon} size={15} color={icon === "star" ? C.amber : C.primary} />}
          </View>
        );
      })}
    </View>
  );
}

const s = StyleSheet.create({
  card: { backgroundColor: C.white, borderRadius: 16, borderWidth: 1, borderColor: C.line, paddingHorizontal: 14, paddingVertical: 2 },
  head: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingTop: 10, paddingBottom: 8 },
  title: { fontSize: 15, fontWeight: "800", color: C.ink },
  pencil: { flexDirection: "row", alignItems: "center", gap: 4, paddingVertical: 4 },
  row: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 11 },
  line: { borderTopWidth: 1, borderTopColor: C.line },
  k: { flex: 1, color: C.muted, fontSize: 14 },
  v: { flexShrink: 1, textAlign: "right", color: C.ink, fontSize: 15, fontWeight: "600" },
  wideV: { flex: 1, textAlign: "right", fontSize: 14, lineHeight: 19 },
  note: { color: C.muted, fontSize: 13, textAlign: "center", marginTop: -4 },
});
