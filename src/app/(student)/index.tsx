import Ionicons from "@expo/vector-icons/Ionicons";
import { router } from "expo-router";
import { Pressable, StyleSheet, View } from "react-native";
import { Text } from "@/components/Text";
import type { StudentHome } from "@/api/types";
import { Screen, Section } from "@/components/Screen";
import { Card, ErrorBox, fmtDate, Initials, Loading, Pill } from "@/components/ui";
import { useApi } from "@/hooks/useApi";
import { dateLocale, useLang } from "@/i18n";
import { C, R } from "@/theme";

type Icon = keyof typeof Ionicons.glyphMap;

/** Today: greeting, class, attendance, homework due, latest result and the newest notices. */
export default function Today() {
  const { t, hi } = useLang();
  const q = useApi<StudentHome>("/student/home");
  const d = q.data;

  if (q.isLoading) return <Loading />;
  const sunday = new Date().getDay() === 0;
  const closed = d ? !d.school_day.is_open || sunday : false;
  const closedText = d?.school_day.holiday ? `${d.school_day.holiday} · ${t("Closed", "बंद")}` : sunday ? t("Sunday · Closed", "रविवार · बंद") : t("Holiday · Closed", "छुट्टी · बंद");

  return (
    <Screen
      title={t("Dashboard", "डैशबोर्ड")}
      sub={d ? `${t("Session", "सत्र")} ${d.session}` : undefined}
      refreshing={q.isRefetching}
      onRefresh={q.refetch}
      right={
        // Announcements and Ask the school: icon buttons only.
        <View style={{ flexDirection: "row", gap: 8 }}>
          <IconBtn icon="megaphone" tint="#e11d48" bg="#fdecf0" label={t("Announcements", "घोषणाएँ")} onPress={() => router.push("/notices")} />
          <IconBtn icon="chatbubbles" tint="#0891b2" bg="#e0f5fa" label={t("Ask the school", "स्कूल से पूछें")} onPress={() => router.push("/queries")} />
        </View>
      }
    >
      {q.errorText && <ErrorBox message={q.errorText} onRetry={q.refetch} />}
      {d && (
        <>
          <View style={s.hero}>
            <Initials name={d.name} size={52} />
            <View style={{ flex: 1 }}>
              <Text style={s.hi}>{t("Hi", "नमस्ते")} {d.first_name} 👋</Text>
              <Text style={s.meta}>{t("Class", "कक्षा")} {d.class_label}{d.roll_no ? ` · ${t("Roll", "रोल")} ${d.roll_no}` : ""}</Text>
              <Text style={s.meta}>{new Date().toLocaleDateString(dateLocale(hi), { weekday: "long", day: "numeric", month: "long" })}</Text>
              {closed && (
                <View style={s.closed}>
                  <Ionicons name="moon" size={12} color={C.red} />
                  <Text style={s.closedText}>{closedText}</Text>
                </View>
              )}
            </View>
          </View>

          <View style={s.tiles}>
            <Tile icon="book" tint="#7c3aed" bg="#f1eafe" label={t("Homework", "गृहकार्य")} value={String(d.homework_left)} note={t("tasks due", "काम बाकी")} onPress={() => router.push("/(student)/homework")} />
            <Tile icon="calendar" tint="#059669" bg="#e3f6ee" label={t("Attendance", "उपस्थिति")} value={d.attendance.percent !== null ? `${d.attendance.percent}%` : "–"} note={`${d.attendance.present_days}/${d.attendance.total_days} ${t("days", "दिन")}`} tone={d.attendance.percent !== null && d.attendance.percent < 75 ? C.red : C.teal} />
            <Tile icon="trophy" tint="#d97706" bg="#fff4e0" label={t("Result", "परिणाम")} value={d.recent_result ? `${Math.round(d.recent_result.percent)}%` : "–"} note={d.recent_result ? `${d.recent_result.term_name} (${d.recent_result.grade})` : t("No results yet", "अभी कोई परिणाम नहीं")} onPress={() => router.push("/(student)/results")} tone={C.amber} />
            <Tile icon="time" tint="#0b68b0" bg="#e6f2fb" label={t("Schedule", "समय-सारणी")} value={closed ? t("Closed", "बंद") : d.class_label} note={closed ? t("no classes today", "आज कक्षा नहीं") : t("today's periods", "आज के पीरियड")} tone={closed ? C.red : C.ink} onPress={() => router.push("/(student)/timetable")} />
          </View>

          <Section title={t("Homework due", "बाकी गृहकार्य")} right={<Text style={s.link} onPress={() => router.push("/(student)/homework")}>{t("All →", "सभी →")}</Text>} />
          <Card>
            {d.homework_due.length === 0 && <Text style={{ color: C.muted }}>{t("Nothing due. Well done!", "कुछ बाकी नहीं। शाबाश!")}</Text>}
            {d.homework_due.slice(0, 4).map((h, i) => (
              <View key={h.id} style={[s.row, i > 0 && s.rowLine]}>
                <View style={{ flex: 1 }}>
                  <Text style={s.rowTitle}>{h.subject} · {h.title}</Text>
                  <Text style={s.rowNote}>{t("Due", "अंतिम तिथि")} {fmtDate(h.due_on, hi)}{h.teacher ? ` · ${h.teacher}` : ""}</Text>
                </View>
                {h.done ? <Pill text={t("Done", "पूरा")} tone="ok" /> : <Pill text={t("Due", "बाकी")} tone="due" />}
              </View>
            ))}
          </Card>

          <Section title={t("Announcements", "घोषणाएँ")} right={<Text style={s.link} onPress={() => router.push("/notices")}>{t("All →", "सभी →")}</Text>} />
          <Card>
            {d.notices.length === 0 && <Text style={{ color: C.muted }}>{t("No announcements.", "कोई घोषणा नहीं।")}</Text>}
            {d.notices.slice(0, 3).map((n, i) => (
              <View key={n.id} style={[{ paddingVertical: 10 }, i > 0 && s.rowLine]}>
                <Text style={s.rowTitle}>{n.title}</Text>
                <Text style={s.rowNote} numberOfLines={2}>{n.body}</Text>
                <Text style={[s.rowNote, { marginTop: 4 }]}>{fmtDate(n.sent_at, hi)}</Text>
              </View>
            ))}
          </Card>
        </>
      )}
    </Screen>
  );
}

function Tile({ icon, tint, bg, label, value, note, onPress, tone = C.ink }: { icon: Icon; tint: string; bg: string; label: string; value: string; note: string; onPress?: () => void; tone?: string }) {
  return (
    <Pressable onPress={onPress} disabled={!onPress} style={({ pressed }) => [s.tile, pressed && { opacity: 0.85 }]}>
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
        <Text style={s.tileLabel} numberOfLines={1}>{label}</Text>
        <View style={[s.tileIcon, { backgroundColor: bg }]}>
          <Ionicons name={icon} size={18} color={tint} />
        </View>
      </View>
      <Text style={[s.tileValue, { color: tone }]} numberOfLines={1}>{value}</Text>
      <Text style={s.tileNote} numberOfLines={1}>{note}</Text>
    </Pressable>
  );
}

function IconBtn({ icon, tint, bg, label, onPress }: { icon: Icon; tint: string; bg: string; label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} hitSlop={4} style={({ pressed }) => [s.iconBtn, { backgroundColor: bg }, pressed && { opacity: 0.8 }]}>
      <Ionicons name={icon} size={21} color={tint} />
    </Pressable>
  );
}

const s = StyleSheet.create({
  hero: { flexDirection: "row", alignItems: "center", gap: 14, backgroundColor: C.primaryXlight, borderRadius: 24, padding: 16, borderWidth: 1, borderColor: C.edge },
  hi: { fontSize: 20, fontWeight: "800", color: C.ink },
  meta: { fontSize: 14, color: C.muted, marginTop: 2 },
  closed: { flexDirection: "row", alignItems: "center", gap: 4, alignSelf: "flex-start", backgroundColor: "#fdecec", borderRadius: 999, paddingHorizontal: 9, paddingVertical: 3, marginTop: 6 },
  closedText: { color: C.red, fontSize: 12, fontWeight: "700" },
  tiles: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  tile: { width: "48.5%", flexGrow: 1, backgroundColor: C.white, borderRadius: R.lg, borderWidth: 1, borderColor: C.line, padding: 14 },
  tileIcon: { width: 34, height: 34, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  tileLabel: { flex: 1, fontSize: 12, fontWeight: "800", color: C.muted, textTransform: "uppercase", letterSpacing: 0.6 },
  tileValue: { fontSize: 26, fontWeight: "800", marginTop: 6 },
  tileNote: { fontSize: 12.5, color: C.muted, marginTop: 2 },
  iconBtn: { width: 42, height: 42, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  link: { color: C.primary, fontWeight: "700", fontSize: 14 },
  row: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 10 },
  rowLine: { borderTopWidth: 1, borderTopColor: C.line },
  rowTitle: { fontSize: 15, fontWeight: "700", color: C.ink },
  rowNote: { fontSize: 13, color: C.muted, marginTop: 2 },
});
