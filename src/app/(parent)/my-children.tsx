import Ionicons from "@expo/vector-icons/Ionicons";
import { router } from "expo-router";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { useAuth } from "@/auth/AuthProvider";
import { Screen } from "@/components/Screen";
import { useDialog } from "@/components/Dialog";
import { Pressable } from "@/components/Tap";
import { Text } from "@/components/Text";
import { fmtDate, Initials, Pill } from "@/components/ui";
import { relationLabel, shortName } from "@/format";
import { useApi } from "@/hooks/useApi";
import { useLang } from "@/i18n";
import { kidClass, useChild } from "@/parent/ChildProvider";
import { C } from "@/theme";

type ChildDetail = { id: string; admission_no: string; first_name: string; last_name: string | null; date_of_birth: string | null; gender: string | null; class_name: string | null; section_name: string | null; roll_no: number | null };
const GENDER: Record<string, [string, string]> = { male: ["Male", "पुरुष"], female: ["Female", "महिला"], other: ["Other", "अन्य"] };

/**
 * My children (opened from My details): the child the parent is viewing opens first, with their details; with more
 * than one child, the others are buttons on top — pressing one shows that child's details.
 */
export default function MyChildren() {
  const { refresh } = useAuth();
  const { kids, current, choose } = useChild();
  const { t, hi } = useLang();
  const confirm = useDialog();
  const [shownId, setShownId] = useState<string | null>(current?.id ?? kids[0]?.id ?? null);
  const kid = kids.find((k) => k.id === shownId) ?? current ?? kids[0];
  const detail = useApi<ChildDetail>(kid ? `/parent/children/${kid.id}` : null);
  const [refreshing, setRefreshing] = useState(false);

  const reload = async () => {
    setRefreshing(true);
    await Promise.all([refresh(), detail.refetch()]);
    setRefreshing(false);
  };

  const showEverywhere = async () => {
    if (!kid || kid.id === current?.id) return;
    const name = shortName(kid.name, kid.first_name);
    const ok = await confirm({
      title: t(`Show ${name}'s school day?`, `${name} की जानकारी दिखाएँ?`),
      message: t("Every page will show this child until you switch again.", "जब तक आप फिर न बदलें, हर पेज इसी बच्चे की जानकारी दिखाएगा।"),
      confirmText: t("Switch", "बदलें"),
      icon: "swap-horizontal",
    });
    if (ok) choose(kid.id);
  };

  if (!kid) {
    return (
      <Screen title={t("My children", "मेरे बच्चे")}>
        <Text style={{ color: C.muted, textAlign: "center" }}>{t("No child is linked to your login yet.", "आपके लॉगिन से अभी कोई बच्चा जुड़ा नहीं है।")}</Text>
      </Screen>
    );
  }

  const d = detail.data;
  const viewing = kid.id === current?.id;
  const g = d?.gender ? GENDER[d.gender]?.[hi ? 1 : 0] ?? d.gender : null;

  return (
    // The same header as every section: the blue top bar, then the title and one line.
    <Screen title={t("My children", "मेरे बच्चे")} sub={t("Each child's details", "हर बच्चे की जानकारी")} refreshing={refreshing} onRefresh={() => void reload()}>
      {/* The children as buttons on top (only with more than one) */}
      {kids.length > 1 && (
        <View style={s.tabs}>
          {kids.map((k) => {
            const on = k.id === kid.id;
            return (
              <Pressable key={k.id} onPress={() => setShownId(k.id)} accessibilityRole="button" accessibilityState={{ selected: on }}
                style={({ pressed }) => [s.tab, on && s.tabOn, pressed && !on && { backgroundColor: C.wash }]}>
                <Initials name={k.name} size={26} />
                <Text style={[s.tabText, on && s.tabTextOn]} numberOfLines={1}>{shortName(k.name, k.first_name)}</Text>
              </Pressable>
            );
          })}
        </View>
      )}

      {/* The chosen child's details */}
      <View style={s.card}>
        {/* The DP with the name level with its centre: English and Hindi on one line */}
        <View style={s.head}>
          <Initials name={kid.name} size={48} />
          <Text style={[s.name, { flex: 1 }]} numberOfLines={1}>
            {kid.name}
            {kid.full_name_hi ? <Text style={s.hiName}>{"  ·  "}{kid.full_name_hi}</Text> : null}
          </Text>
          <Pressable onPress={() => router.push({ pathname: "/child-edit", params: { id: kid.id } })} hitSlop={10} accessibilityRole="button" accessibilityLabel={t("Edit name and gender", "नाम और लिंग बदलें")} style={s.pencil}>
            <Ionicons name="pencil" size={14} color={C.primary} />
            <Text style={{ color: C.primary, fontWeight: "700", fontSize: 13 }}>{t("Edit", "बदलें")}</Text>
          </Pressable>
        </View>
        {/* Class and "Viewing now" on one line below, starting where the name starts */}
        {kidClass(kid, hi) || viewing ? (
          <View style={s.tags}>
            {kidClass(kid, hi) ? <Pill text={kidClass(kid, hi)} tone="info" /> : null}
            {viewing ? <Pill text={`👁 ${t("Viewing now", "अभी देख रहे हैं")}`} tone="ok" /> : null}
          </View>
        ) : null}
        <View style={{ marginTop: 6 }}>
          {([
            [t("Admission no.", "प्रवेश संख्या"), kid.admission_no],
            [t("Class", "कक्षा"), kidClass(kid, hi) || null],
            [t("Roll no.", "रोल नंबर"), kid.roll_no ? String(kid.roll_no) : null],
            [t("Date of birth", "जन्म तिथि"), d?.date_of_birth ? fmtDate(d.date_of_birth, hi) : null],
            [t("Gender", "लिंग"), g],
            [t("You are", "आप हैं"), kid.relation ? relationLabel(kid.relation, hi) : null],
          ] as [string, string | null][]).map(([k, v]) => (
            <View key={k} style={[s.row, s.line]}>
              <Text style={s.k}>{k}</Text>
              <Text style={s.v}>{v || "–"}</Text>
            </View>
          ))}
        </View>
      </View>

      {/* Another child than the one every page shows: switch the whole app to them */}
      {!viewing && (
        <Pressable onPress={() => void showEverywhere()} accessibilityRole="button" style={({ pressed }) => [s.switch, pressed && { opacity: 0.85 }]}>
          <Ionicons name="swap-horizontal" size={18} color={C.white} />
          <Text style={s.switchText}>{t("Show this child on every page", "हर पेज पर इसी बच्चे को दिखाएँ")}</Text>
        </Pressable>
      )}
      <Text style={s.note}>{t("Class, roll number and admission details are kept by the school.", "कक्षा, रोल नंबर और प्रवेश की जानकारी स्कूल रखता है।")}</Text>
    </Screen>
  );
}

const s = StyleSheet.create({
  tabs: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  tab: { flexDirection: "row", alignItems: "center", gap: 7, backgroundColor: C.white, borderRadius: 10, borderWidth: 1, borderColor: C.line, paddingLeft: 6, paddingRight: 12, minHeight: 40, maxWidth: "100%" },
  tabOn: { borderColor: C.primary, backgroundColor: C.primaryXlight },
  tabText: { flexShrink: 1, fontSize: 14, fontWeight: "600", color: C.muted },
  tabTextOn: { color: C.primaryDark, fontWeight: "800" },
  card: { backgroundColor: C.white, borderRadius: 16, borderWidth: 1, borderColor: C.line, paddingHorizontal: 14, paddingTop: 14, paddingBottom: 4 },
  head: { flexDirection: "row", alignItems: "center", gap: 12 },
  name: { fontSize: 17, fontWeight: "800", color: C.ink },
  hiName: { fontSize: 15, fontWeight: "600", color: C.primaryDark },
  // In from the card's edge by the DP's width and gap, so the tags start under the name.
  tags: { flexDirection: "row", flexWrap: "nowrap", gap: 6, marginTop: 6, marginLeft: 48 + 12 },
  pencil: { flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999, backgroundColor: C.primaryXlight },
  row: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 11 },
  line: { borderTopWidth: 1, borderTopColor: C.line },
  k: { flex: 1, color: C.muted, fontSize: 14 },
  v: { flexShrink: 1, textAlign: "right", color: C.ink, fontSize: 15, fontWeight: "600" },
  switch: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, minHeight: 48, borderRadius: 12, backgroundColor: C.primary },
  switchText: { color: C.white, fontWeight: "700", fontSize: 15 },
  note: { color: C.muted, fontSize: 13, textAlign: "center" },
});
