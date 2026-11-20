import Ionicons from "@expo/vector-icons/Ionicons";
import { router } from "expo-router";
import { StyleSheet, View } from "react-native";
import { Pressable } from "@/components/Tap";
import { Text } from "@/components/Text";
import type { Entitlements, StudentHome } from "@/api/types";
import { Screen } from "@/components/Screen";
import { ErrorBox, fmtDate, Initials, Loading } from "@/components/ui";
import { useApi } from "@/hooks/useApi";
import { shortName } from "@/format";
import { dateLocale, useLang } from "@/i18n";
import { band } from "@/scoreBand";
import { C, R } from "@/theme";

type Icon = keyof typeof Ionicons.glyphMap;

/**
 * The student's Dashboard, laid out like the parent's: a compact greeting card, four quick numbers, the latest result
 * and the latest notice side by side, and the homework due, full width, last. The class is in the top bar.
 */
export default function Today() {
  const { t, hi } = useLang();
  const q = useApi<StudentHome>("/student/home");
  // The same cached answer the tab bar uses: a switched-off module's tile does not lead to a hidden tab.
  const ent = useApi<Entitlements>("/me/entitlements");
  const on = (m: string) => !ent.data || ent.data.modules.includes(m);
  const d = q.data;

  if (q.isLoading) return <Loading />;
  const sunday = new Date().getDay() === 0;
  const closed = d ? !d.school_day.is_open || sunday : false;
  const closedText = d?.school_day.holiday ? `${d.school_day.holiday} · ${t("Closed", "बंद")}` : sunday ? t("Sunday · Closed", "रविवार · बंद") : t("Holiday · Closed", "छुट्टी · बंद");
  const notice = d?.notices[0] ?? null;
  const result = d?.recent_result ?? null;

  return (
    <Screen
      title={t("Dashboard", "डैशबोर्ड")}
      refreshing={q.isRefetching}
      onRefresh={q.refetch}
      right={
        // Announcements are behind the bell in the top bar, so only Ask the school here.
        <IconBtn icon="chatbubbles" tint="#0891b2" bg="#e0f5fa" label={t("Ask the school", "स्कूल से पूछें")} onPress={() => router.push("/queries")} />
      }
    >
      {q.errorText && <ErrorBox message={q.errorText} onRetry={q.refetch} />}
      {d && (
        <>
          {/* Welcome: the greeting, then today's date and status */}
          <View style={s.hero}>
            {/* The greeting sits level with the centre of the DP */}
            <View style={s.heroTop}>
              <Initials name={d.name} size={40} />
              <Text style={[s.hi, { flex: 1 }]} numberOfLines={1}>{t("Hello", "नमस्ते")}, {shortName(d.name, d.first_name)} 👋</Text>
            </View>
            {/* Date and status below, lined up with the greeting text (not under the DP) */}
            <View>
              <View style={[s.chips, { marginLeft: DATE_INDENT }]}>
                <Text style={s.meta}>{new Date().toLocaleDateString(dateLocale(hi), { weekday: "short", day: "numeric", month: "short" })}</Text>
                {closed ? (
                  <View style={[s.status, { backgroundColor: "#fdecec" }]}>
                    <Ionicons name="moon" size={12} color={C.red} />
                    <Text style={[s.statusText, { color: C.red }]}>{closedText}</Text>
                  </View>
                ) : (() => {
                  // not_marked, absent, or in school (present, late, half day...)
                  const st = d.attendance.today_status;
                  const kind = !st || st === "not_marked" ? "none" : st === "absent" ? "absent" : "in";
                  const [bg, fg, dot] = kind === "absent" ? ["#fdecec", C.red, C.red] : kind === "in" ? ["#e3f6ee", "#047857", "#059669"] : [C.wash, C.muted, C.muted];
                  return (
                    <View style={[s.status, { backgroundColor: bg }]}>
                      <View style={[s.dot, { backgroundColor: dot }]} />
                      <Text style={[s.statusText, { color: fg }]}>
                        {kind === "in" ? t("In school today", "आज स्कूल में") : kind === "absent" ? t("Absent today", "आज अनुपस्थित") : t("Attendance not marked yet", "उपस्थिति अभी नहीं लगी")}
                      </Text>
                    </View>
                  );
                })()}
              </View>
            </View>
          </View>

          {/* Quick numbers */}
          <View style={s.tiles}>
            {/* Nothing left: "✓ Completed" instead of a 0 */}
            <Tile icon="book" tint="#7c3aed" bg="#f1eafe" label={t("Homework", "गृहकार्य")}
              value={d.homework_left > 0 ? String(d.homework_left) : `✓ ${t("Completed", "पूरा")}`}
              note={d.homework_left > 0 ? t("tasks due", "काम बाकी") : t("all homework done", "सारा गृहकार्य पूरा")}
              tone={d.homework_left > 0 ? C.ink : C.teal} onPress={() => router.push("/(student)/homework")} />
            <Tile icon="calendar" tint="#059669" bg="#e3f6ee" label={t("Attendance", "उपस्थिति")} value={d.attendance.percent !== null ? `${d.attendance.percent}%` : "–"} note={`${d.attendance.present_days}/${d.attendance.total_days} ${t("days", "दिन")}`} tone={d.attendance.percent !== null ? band(d.attendance.percent) : C.ink} />
            {on("report_cards") && (
              <Tile icon="trophy" tint="#d97706" bg="#fff4e0" label={t("Result", "परिणाम")} value={result ? `${Math.round(result.percent)}%` : "–"} note={result ? `${result.term_name} (${result.grade})` : t("No results yet", "अभी कोई परिणाम नहीं")} tone={result ? band(result.percent) : C.ink} onPress={() => router.push("/(student)/results")} />
            )}
            {on("timetable") && (
              <Tile icon="time" tint="#0b68b0" bg="#e6f2fb" label={t("Schedule", "समय-सारणी")} value={closed ? t("Closed", "बंद") : d.class_label} note={closed ? t("no classes today", "आज कक्षा नहीं") : t("today's periods", "आज के पीरियड")} tone={closed ? C.red : C.ink} onPress={() => router.push("/(student)/timetable")} />
            )}
          </View>

          {/* The latest result and the latest notice, side by side (compact) */}
          <View style={s.pair}>
            {on("report_cards") && result && (
              <Pressable onPress={() => router.push("/(student)/results")} accessibilityRole="button" style={({ pressed }) => [s.half, s.box, pressed && { opacity: 0.88 }]}>
                <View style={s.halfHead}>
                  <View style={[s.iconSm, { backgroundColor: "#ffedd5" }]}><Ionicons name="ribbon" size={16} color="#ea580c" /></View>
                  <Text style={s.halfLabel} numberOfLines={1}>{t("Latest result", "नया परिणाम")}</Text>
                </View>
                <Text style={[s.big, { color: band(result.percent) }]} numberOfLines={1}>{Math.round(result.percent * 10) / 10}%</Text>
                <Text style={s.rowNote} numberOfLines={2}>{result.term_name} · {t("Grade", "ग्रेड")} {result.grade}</Text>
                <Text style={[s.link, { marginTop: "auto", paddingTop: 6 }]}>{t("View →", "देखें →")}</Text>
              </Pressable>
            )}
            <Pressable onPress={() => router.push("/(student)/notices")} accessibilityRole="button" style={({ pressed }) => [s.half, s.box, pressed && { opacity: 0.88 }]}>
              <View style={s.halfHead}>
                <View style={[s.iconSm, { backgroundColor: "#fdecf0" }]}><Ionicons name="megaphone" size={16} color="#e11d48" /></View>
                <Text style={s.halfLabel} numberOfLines={1}>{t("Latest notice", "नई सूचना")}</Text>
              </View>
              {notice ? (
                <>
                  <Text style={s.miniTitle} numberOfLines={2}>{notice.title}</Text>
                  <Text style={s.rowNote} numberOfLines={3}>{notice.body}</Text>
                  <Text style={[s.rowNote, { fontSize: 12 }]}>{fmtDate(notice.sent_at, hi)}</Text>
                </>
              ) : (
                <Text style={s.rowNote}>{t("No announcements.", "कोई घोषणा नहीं।")}</Text>
              )}
              <Text style={[s.link, { marginTop: "auto", paddingTop: 6 }]}>{t("All →", "सभी →")}</Text>
            </Pressable>
          </View>

          {/* Homework due, full width, last */}
          <View style={s.box}>
            <View style={s.halfHead}>
              <View style={[s.iconSm, { backgroundColor: "#f1eafe" }]}><Ionicons name="book" size={16} color="#7c3aed" /></View>
              <Text style={s.halfLabel} numberOfLines={1}>{t("Homework due", "बाकी गृहकार्य")}</Text>
              <Text style={s.link} onPress={() => router.push("/(student)/homework")}>{t("All →", "सभी →")}</Text>
            </View>
            {d.homework_due.length === 0 && <Text style={s.rowNote}>{t("Nothing due. Well done!", "कुछ बाकी नहीं। शाबाश!")}</Text>}
            {d.homework_due.slice(0, 4).map((h, i) => (
              <View key={h.id} style={[s.hwRow, i > 0 && s.rowLine]}>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={s.miniTitle} numberOfLines={1}>{h.subject} · {h.title}</Text>
                  <Text style={[s.rowNote, { fontSize: 12 }]} numberOfLines={1}>
                    {t("Due", "अंतिम तिथि")} {fmtDate(h.due_on, hi)}{h.teacher ? ` · ${h.teacher}` : ""}
                  </Text>
                </View>
                <Text style={[s.miniState, { color: h.done ? C.teal : "#b45309" }]}>{h.done ? `✓ ${t("Done", "पूरा")}` : `⏳ ${t("Due", "बाकी")}`}</Text>
              </View>
            ))}
          </View>
        </>
      )}
    </Screen>
  );
}

function Tile({ icon, tint, bg, label, value, note, onPress, tone = C.ink }: { icon: Icon; tint: string; bg: string; label: string; value: string; note: string; onPress?: () => void; tone?: string }) {
  return (
    <Pressable onPress={onPress} disabled={!onPress} style={({ pressed }) => [s.tile, pressed && { opacity: 0.85 }]} accessibilityRole="button" accessibilityLabel={`${label}: ${value}`}>
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 6 }}>
        <Text style={s.tileLabel} numberOfLines={1}>{label}</Text>
        <View style={[s.tileIcon, { backgroundColor: bg }]}>
          <Ionicons name={icon} size={16} color={tint} />
        </View>
      </View>
      <Text style={[s.tileValue, { color: tone }]} numberOfLines={1} adjustsFontSizeToFit>{value}</Text>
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

/** Where the date line starts: a little in from the card's edge, left of the greeting text. */
const DATE_INDENT = 24;

const s = StyleSheet.create({
  // White card with a slim brand-blue edge on the left and a soft shadow (as on the parent's dashboard).
  hero: {
    gap: 4, backgroundColor: C.white, borderRadius: 16, paddingHorizontal: 12, paddingVertical: 24,
    borderWidth: 1, borderColor: C.line, borderLeftWidth: 4, borderLeftColor: C.primary,
    elevation: 2, shadowColor: "#0b2540", shadowOpacity: 0.06, shadowRadius: 8, shadowOffset: { width: 0, height: 2 },
  },
  heroTop: { flexDirection: "row", alignItems: "center", gap: 12 },
  hi: { fontSize: 17, fontWeight: "800", color: C.ink },
  // Room between the date and the status chip.
  chips: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", columnGap: 25, rowGap: 6, marginTop: 6 },
  meta: { fontSize: 13, color: C.muted },
  status: { flexDirection: "row", alignItems: "center", gap: 5, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
  statusText: { fontSize: 12.5, fontWeight: "700" },
  dot: { width: 7, height: 7, borderRadius: 4 },
  tiles: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  tile: { width: "48.5%", flexGrow: 1, backgroundColor: C.white, borderRadius: R.md, borderWidth: 1, borderColor: C.line, paddingHorizontal: 12, paddingVertical: 10 },
  tileIcon: { width: 28, height: 28, borderRadius: 8, alignItems: "center", justifyContent: "center" },
  tileLabel: { flex: 1, fontSize: 11, fontWeight: "800", color: C.muted, textTransform: "uppercase", letterSpacing: 0.5 },
  tileValue: { fontSize: 20, fontWeight: "800", marginTop: 4 },
  tileNote: { fontSize: 12, color: C.muted, marginTop: 1 },
  // Two compact cards per line.
  pair: { flexDirection: "row", gap: 8, alignItems: "stretch" },
  half: { flex: 1, minWidth: 0 },
  box: { backgroundColor: C.white, borderRadius: R.lg, borderWidth: 1, borderColor: C.line, padding: 12, gap: 4 },
  halfHead: { flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 2 },
  halfLabel: { flex: 1, fontSize: 11, fontWeight: "800", color: C.muted, textTransform: "uppercase", letterSpacing: 0.5 },
  iconSm: { width: 26, height: 26, borderRadius: 8, alignItems: "center", justifyContent: "center" },
  big: { fontSize: 22, fontWeight: "800", color: C.ink },
  hwRow: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 8 },
  miniTitle: { fontSize: 13.5, fontWeight: "700", color: C.ink },
  miniState: { fontSize: 11.5, fontWeight: "700" },
  iconBtn: { width: 42, height: 42, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  link: { color: C.primary, fontWeight: "700", fontSize: 14 },
  rowLine: { borderTopWidth: 1, borderTopColor: C.line },
  rowNote: { fontSize: 13, color: C.muted, marginTop: 2 },
});
