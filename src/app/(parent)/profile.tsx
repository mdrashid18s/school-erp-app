import Ionicons from "@expo/vector-icons/Ionicons";
import { router } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import type { Guardian } from "@/api/types";
import { useAuth } from "@/auth/AuthProvider";
import { useDialog } from "@/components/Dialog";
import { Screen, Section } from "@/components/Screen";
import { Text } from "@/components/Text";
import { Button, Card, ErrorBox, Initials, Pill } from "@/components/ui";
import { relationLabel } from "@/format";
import { useApi } from "@/hooks/useApi";
import { useLang } from "@/i18n";
import { kidClass, useChild } from "@/parent/ChildProvider";
import { C } from "@/theme";

type Icon = keyof typeof Ionicons.glyphMap;

/** The parent's My Profile (the website's ParentProfile): their details, their children (switch / edit name), the parents, and Log out. */
export default function ParentProfile() {
  const { me, school, signOut, refresh } = useAuth();
  const { kids, current, choose } = useChild();
  const { t, hi } = useLang();
  const confirm = useDialog();
  const parents = useApi<{ guardians: Guardian[]; max_per_child: number }>("/parent/guardians");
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
    <Screen title={t("My Profile", "मेरी प्रोफ़ाइल")} refreshing={refreshing} onRefresh={() => void reload()}>
      {/* Me */}
      <Card style={{ alignItems: "center", paddingVertical: 20 }}>
        <Initials name={p?.name ?? ""} size={72} />
        <Text style={s.name}>{p?.name || "–"}</Text>
        {p?.full_name_hi ? <Text style={s.hiName}>{p.full_name_hi}</Text> : null}
        <View style={{ flexDirection: "row", gap: 6, marginTop: 8 }}>
          <Pill text={t("Parent", "अभिभावक")} tone="info" />
        </View>
        <Text style={s.school}>{school?.name}</Text>
      </Card>

      <Section title={t("My details", "मेरी जानकारी")} right={<EditPencil label={t("Edit", "बदलें")} onPress={() => router.push("/parent-edit")} />} />
      <Card style={{ paddingVertical: 4 }}>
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
      </Card>

      <Section title={t("My children", "मेरे बच्चे")} />
      {kids.length > 1 && <Text style={s.help}>{t("Tap Switch on a child to see their school day; every page then shows that child.", "जिस बच्चे की जानकारी देखनी है, उस पर ‘बदलें’ दबाएँ। सभी पेज उसी बच्चे के लिए खुलेंगे।")}</Text>}
      {kids.map((k) => {
        const on = k.id === current?.id;
        return (
          <Card key={k.id} style={[{ gap: 10 }, on && { borderColor: C.primary, borderWidth: 1.5 }]}>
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
              <Button title={t("Switch to this child", "इस बच्चे पर बदलें")} tone="ghost" onPress={() => void switchTo(k.id, k.first_name)} style={{ minHeight: 44 }} />
            )}
          </Card>
        );
      })}

      <Section
        title={t("Parents", "माता-पिता")}
        right={!full ? (
          <Pressable onPress={() => router.push("/parent-add")} hitSlop={8} style={s.add} accessibilityRole="button">
            <Ionicons name="add" size={16} color={C.white} />
            <Text style={{ color: C.white, fontWeight: "700", fontSize: 13 }}>{t("Add parent", "अभिभावक जोड़ें")}</Text>
          </Pressable>
        ) : undefined}
      />
      <Text style={s.help}>{t("The primary contact is who the school reaches first.", "मुख्य संपर्क को स्कूल के संदेश और सूचनाएँ सबसे पहले मिलती हैं।")}</Text>
      {parents.errorText && <ErrorBox message={parents.errorText} onRetry={parents.refetch} />}
      <Card style={{ paddingVertical: 4 }}>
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
        {full && <Text style={[s.help, { paddingVertical: 8 }]}>{t("Both parents are added. To change one, ask the school office.", "दोनों अभिभावक जुड़े हैं। बदलने के लिए स्कूल ऑफ़िस से कहें।")}</Text>}
      </Card>

      <Link icon="chatbubbles" tint="#0891b2" bg="#e0f5fa" label={t("Ask the school", "स्कूल से पूछें")} onPress={() => router.push("/queries")} />
      <Link icon="megaphone" tint="#e11d48" bg="#fdecf0" label={t("Announcements", "घोषणाएँ")} onPress={() => router.push("/notices")} />
      <Link icon="key" tint="#d97706" bg="#fff4e0" label={t("Change password", "पासवर्ड बदलें")} onPress={() => router.push("/change-password")} />
      <Button title={t("Log out", "लॉग आउट")} tone="ghost" onPress={() => void logout()} busy={leaving} style={{ borderColor: "#f3c9c6", marginTop: 4 }} />
    </Screen>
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

function EditPencil({ onPress, label }: { onPress: () => void; label: string }) {
  return (
    <Pressable onPress={onPress} hitSlop={10} accessibilityRole="button" accessibilityLabel={label} style={s.pencil}>
      <Ionicons name="pencil" size={14} color={C.primary} />
      <Text style={{ color: C.primary, fontWeight: "700", fontSize: 13 }}>{label}</Text>
    </Pressable>
  );
}

const s = StyleSheet.create({
  name: { fontSize: 22, fontWeight: "800", color: C.ink, marginTop: 12 },
  hiName: { fontSize: 16, color: C.muted, marginTop: 2 },
  school: { fontSize: 14, color: C.primary, fontWeight: "600", marginTop: 8 },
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
