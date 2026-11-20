import Ionicons from "@expo/vector-icons/Ionicons";
import { router } from "expo-router";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import type { Guardian } from "@/api/types";
import { useAuth } from "@/auth/AuthProvider";
import { Screen } from "@/components/Screen";
import { Pressable } from "@/components/Tap";
import { Text } from "@/components/Text";
import { ErrorBox } from "@/components/ui";
import { relationLabel } from "@/format";
import { useApi } from "@/hooks/useApi";
import { useLang } from "@/i18n";
import { useChild } from "@/parent/ChildProvider";
import { C } from "@/theme";

/**
 * My details (opened from My Profile): the parent's own details, the other parent's (their partner's), and a
 * My children button that opens the children's details.
 */
export default function MyDetails() {
  const { me, refresh } = useAuth();
  const { kids } = useChild();
  const { t, hi } = useLang();
  const parents = useApi<{ guardians: Guardian[]; max_per_child: number }>("/parent/guardians");
  const [refreshing, setRefreshing] = useState(false);
  const p = me?.profile;
  const mine = parents.data?.guardians.find((g) => g.is_me);
  const partners = (parents.data?.guardians ?? []).filter((g) => !g.is_me);
  // The signed-in parent (from their own profile when the list is not loaded yet) and the other parent,
  // father first and mother second, so the mother's number is the secondary one.
  const self: Guardian = mine ?? { id: "me", name: p?.name ?? "", phone: p?.phone ?? me?.phone ?? "", relation: "", is_primary: false, is_me: true };
  const order = (g: Guardian) => (g.relation === "father" ? 0 : g.relation === "mother" ? 2 : 1);
  const people = [self, ...partners].sort((a, b) => order(a) - order(b) || Number(b.is_me) - Number(a.is_me));
  const who = (g?: Guardian) => (g ? [g.name, relationLabel(g.relation, hi)].filter(Boolean).join(" · ") : null);
  const canAdd = !!parents.data && kids.length > 0 && parents.data.guardians.length < parents.data.max_per_child;

  const reload = async () => {
    setRefreshing(true);
    await Promise.all([refresh(), parents.refetch()]);
    setRefreshing(false);
  };

  return (
    // The same header as every section: the blue top bar, then the title and one line.
    <Screen title={t("Parent details", "अभिभावक की जानकारी")} sub={t("You, the other parent and your children", "आप, दूसरे अभिभावक और आपके बच्चे")} refreshing={refreshing} onRefresh={() => void reload()}>
      {/* Father and mother in one card: both names on top, then the shared details. The father's number is the
          primary one and the mother's the secondary one (whoever of the two is signed in). */}
      {parents.errorText && <ErrorBox message={parents.errorText} onRetry={parents.refetch} />}
      <View style={s.card}>
        {/* Edit inside the card, at its top right (no box) */}
        <View style={{ alignItems: "flex-end", paddingTop: 8 }}>
          <EditPencil label={t("Edit", "बदलें")} onPress={() => router.push("/parent-edit")} />
        </View>
        {/* The parents' names as rows like the rest ("Md Rashid · Father") */}
        <Rows rows={[
          [t("Primary parent", "मुख्य अभिभावक"), who(people[0]), "star"],
          [t("Primary number", "मुख्य नंबर"), people[0]?.phone],
          [t("Secondary parent", "दूसरे अभिभावक"), who(people[1]), "person"],
          [t("Secondary number", "दूसरा नंबर"), people[1]?.phone],
          ["WhatsApp", p?.whatsapp],
          [t("Email", "ईमेल"), p?.email],
          [t("Occupation", "व्यवसाय"), p?.occupation],
          [t("Address", "पता"), p?.address, "wide"],
        ]} />
      </View>
      {canAdd && partners.length === 0 && (
        <Pressable onPress={() => router.push("/parent-add")} accessibilityRole="button" style={({ pressed }) => [s.add, pressed && { opacity: 0.85 }]}>
          <Ionicons name="person-add" size={18} color={C.primary} />
          <Text style={s.addText}>{t("Add the other parent", "दूसरे अभिभावक को जोड़ें")}</Text>
        </Pressable>
      )}
      {partners.length > 0 && <Text style={s.note}>{t("To change the other parent's details, ask the school office.", "दूसरे अभिभावक की जानकारी बदलवाने के लिए स्कूल ऑफ़िस से कहें।")}</Text>}

      {/* My children: opens the children's details */}
      <Pressable onPress={() => router.push("/(parent)/my-children")} accessibilityRole="button" style={({ pressed }) => [s.link, pressed && { backgroundColor: C.wash }]}>
        <View style={[s.linkIcon, { backgroundColor: "#eef2ff" }]}><Ionicons name="school" size={18} color="#4f46e5" /></View>
        <Text style={s.linkText}>{t("My children", "मेरे बच्चे")} · {kids.length}</Text>
        <Ionicons name="chevron-forward" size={18} color={C.muted} />
      </Pressable>
    </Screen>
  );
}

function Rows({ rows }: { rows: [string, string | null | undefined, ("star" | "person" | "wide")?][] }) {
  return (
    <View>
      {rows.map(([k, v, kind], i) => {
        const wide = kind === "wide";
        const icon = kind === "star" || kind === "person" ? kind : null;
        return (
        <View key={k} style={[s.row, i > 0 && s.line, wide && { paddingVertical: 8 }]}>
          {/* The address: the word "Address", then the address right after it using the whole width, so the
              row stays short (at most two lines) */}
          <Text style={[s.k, wide && { flex: 0 }]}>{k}</Text>
          <Text style={[s.v, wide && s.wideV]} numberOfLines={2}>{v || "–"}</Text>
          {/* Primary parent has a gold star, Secondary parent a person, at the right end after the name */}
          {icon && <Ionicons name={icon} size={15} color={icon === "star" ? C.amber : C.primary} />}
        </View>
        );
      })}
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
  card: { backgroundColor: C.white, borderRadius: 16, borderWidth: 1, borderColor: C.line, paddingHorizontal: 14, paddingVertical: 2 },
  head: { flexDirection: "row", alignItems: "center", gap: 12 },
  name: { fontSize: 17, fontWeight: "800", color: C.ink },
  tags: { flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 4 },
  row: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 11 },
  line: { borderTopWidth: 1, borderTopColor: C.line },
  k: { flex: 1, color: C.muted, fontSize: 14 },
  v: { flexShrink: 1, textAlign: "right", color: C.ink, fontSize: 15, fontWeight: "600" },
  // The address uses the whole width after its word (so it takes fewer lines) but stays on the right like the rest.
  wideV: { flex: 1, flexShrink: 1, textAlign: "right", fontSize: 14, lineHeight: 19 },
  note: { color: C.muted, fontSize: 13, textAlign: "center", marginTop: -4 },
  add: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, minHeight: 48, borderRadius: 14, borderWidth: 1.5, borderColor: C.edge, borderStyle: "dashed", backgroundColor: C.white },
  addText: { color: C.primary, fontWeight: "700", fontSize: 15 },
  link: { flexDirection: "row", alignItems: "center", gap: 12, backgroundColor: C.white, borderRadius: 16, borderWidth: 1, borderColor: C.line, padding: 14 },
  linkIcon: { width: 34, height: 34, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  linkText: { flex: 1, color: C.ink, fontWeight: "700", fontSize: 15 },
  pencil: { flexDirection: "row", alignItems: "center", gap: 4, paddingVertical: 4 },
});
