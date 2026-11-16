import Ionicons from "@expo/vector-icons/Ionicons";
import { router } from "expo-router";
import { Pressable, StyleSheet, View } from "react-native";
import type { ParentHome } from "@/api/types";
import { useAuth } from "@/auth/AuthProvider";
import { Screen, Section } from "@/components/Screen";
import { Text } from "@/components/Text";
import { Card, ErrorBox, fmtDate, Initials, Loading, Pill } from "@/components/ui";
import { rupees } from "@/format";
import { useApi } from "@/hooks/useApi";
import { dateLocale, useLang } from "@/i18n";
import { useChild } from "@/parent/ChildProvider";
import { band } from "@/scoreBand";
import { C, R } from "@/theme";

type Icon = keyof typeof Ionicons.glyphMap;

/**
 * The parent's Dashboard (the website's ParentHome): a welcome card with the child they are looking at and today's
 * attendance, four quick numbers, homework, the latest notice, the next fee due and the latest result.
 */
export default function ParentDashboard() {
  const { t, hi } = useLang();
  const { me } = useAuth();
  const { current, kids } = useChild();
  const q = useApi<ParentHome>("/parent/home");
  const d = q.data;

  if (q.isLoading) return <Loading />;
  const card = d?.children.find((c) => c.id === current?.id) ?? d?.children[0];
  const att = card?.attendance;
  const result = card?.result ?? null;
  const sunday = new Date().getDay() === 0;
  const closed = d?.school_day ? !d.school_day.is_open || sunday : sunday;
  const closedText = d?.school_day?.holiday ? `${d.school_day.holiday} · ${t("Closed", "बंद")}` : sunday ? t("Sunday · Closed", "रविवार · बंद") : t("Holiday · Closed", "छुट्टी · बंद");
  const parentFirst = (me?.profile?.name ?? "").trim();

  return (
    <Screen
      title={t("Dashboard", "डैशबोर्ड")}
      sub={d?.session ? `${t("Session", "सत्र")} ${d.session}` : undefined}
      refreshing={q.isRefetching}
      onRefresh={q.refetch}
      right={
        <View style={{ flexDirection: "row", gap: 8 }}>
          <IconBtn icon="megaphone" tint="#e11d48" bg="#fdecf0" label={t("Announcements", "घोषणाएँ")} onPress={() => router.push("/notices")} />
          <IconBtn icon="chatbubbles" tint="#0891b2" bg="#e0f5fa" label={t("Ask the school", "स्कूल से पूछें")} onPress={() => router.push("/queries")} />
        </View>
      }
    >
      {q.errorText && <ErrorBox message={q.errorText} onRetry={q.refetch} />}
      {d && !card && (
        <Card><Text style={{ color: C.muted, textAlign: "center" }}>{t("No child is linked to your login yet. Please ask the school office.", "आपके लॉगिन से अभी कोई बच्चा जुड़ा नहीं है। कृपया स्कूल ऑफ़िस से पूछें।")}</Text></Card>
      )}
      {d && card && (
        <>
          {/* Welcome */}
          <View style={s.hero}>
            <Initials name={card.name} size={52} />
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={s.hi} numberOfLines={1}>{t("Hello", "नमस्ते")}, {parentFirst} 👋</Text>
              <View style={s.chips}>
                <View style={s.kidChip}>
                  <Text style={s.kidChipText} numberOfLines={1}>🎒 {card.first_name}{card.class_label ? ` · ${card.class_label}` : ""}</Text>
                </View>
                {kids.length > 1 && (
                  <Pressable onPress={() => router.push("/choose-child")} hitSlop={6} accessibilityRole="button">
                    <Text style={s.switch}>{t("Switch child →", "बच्चा बदलें →")}</Text>
                  </Pressable>
                )}
              </View>
              <Text style={s.meta}>{new Date().toLocaleDateString(dateLocale(hi), { weekday: "long", day: "numeric", month: "long" })}</Text>
              <View style={s.chips}>
                {closed ? (
                  <View style={[s.status, { backgroundColor: "#fdecec" }]}>
                    <Ionicons name="moon" size={12} color={C.red} />
                    <Text style={[s.statusText, { color: C.red }]}>{closedText}</Text>
                  </View>
                ) : att ? (
                  att.today === null ? (
                    <View style={[s.status, { backgroundColor: C.wash }]}>
                      <Ionicons name="time-outline" size={12} color={C.muted} />
                      <Text style={[s.statusText, { color: C.muted }]}>{t("Attendance not marked yet", "उपस्थिति अभी नहीं लगी")}</Text>
                    </View>
                  ) : (
                    <View style={[s.status, { backgroundColor: att.today === "absent" ? "#fdecec" : "#e3f6ee" }]}>
                      <View style={[s.dot, { backgroundColor: att.today === "absent" ? C.red : "#059669" }]} />
                      <Text style={[s.statusText, { color: att.today === "absent" ? C.red : "#047857" }]}>
                        {card.first_name} {att.today === "absent" ? t("is absent today", "आज अनुपस्थित है") : t("is in school", "स्कूल में है")}
                        {att.marked_at ? ` · ${new Date(att.marked_at).toLocaleTimeString(dateLocale(hi), { hour: "numeric", minute: "2-digit" })}` : ""}
                      </Text>
                    </View>
                  )
                ) : null}
              </View>
            </View>
          </View>

          {/* All children together (only with more than one) */}
          {d.children.length > 1 && (
            <Card style={{ flexDirection: "row", flexWrap: "wrap", gap: 14, paddingVertical: 12 }}>
              {card.fees !== undefined && (
                <Text style={s.sumText}>{t("All children due", "सभी बच्चों का बकाया")}: <Text style={{ fontWeight: "800" }}>{rupees(d.total_due_paise)}</Text></Text>
              )}
              <Text style={s.sumText}>{d.absent_today} {t("absent today", "आज अनुपस्थित")}</Text>
            </Card>
          )}

          {/* Quick numbers */}
          <View style={s.tiles}>
            {att && (
              <Tile icon="calendar" tint="#059669" bg="#e3f6ee" label={t("Attendance", "उपस्थिति")} value={att.percent != null ? `${att.percent}%` : "–"}
                note={t("this session", "इस सत्र")} tone={att.percent != null ? band(att.percent) : C.ink} onPress={() => router.push("/(parent)/attendance")} />
            )}
            {card.fees && (
              <Tile icon="wallet" tint="#d97706" bg="#fff4e0" label={t("Fees due", "बकाया फ़ीस")} value={rupees(card.fees.balance_paise)}
                note={card.fees.next ? (card.fees.next.status === "overdue" ? t("overdue", "देय तिथि निकल गई") : t("due", "देय")) : t("all paid", "सब जमा")}
                tone={card.fees.overdue_paise > 0 ? C.red : card.fees.balance_paise > 0 ? C.ink : C.teal} onPress={() => router.push("/(parent)/fees")} />
            )}
            {card.result !== undefined && (
              <Tile icon="trophy" tint="#ea580c" bg="#ffedd5" label={t("Result", "परिणाम")} value={card.result ? `${Math.round(card.result.percent)}%` : "–"}
                note={card.result?.name ?? t("No results yet", "अभी कोई परिणाम नहीं")} tone={card.result ? band(card.result.percent) : C.ink} onPress={() => router.push("/(parent)/results")} />
            )}
            <Tile icon="book" tint="#7c3aed" bg="#f1eafe" label={t("Homework", "गृहकार्य")} value={String(card.homework.length)}
              note={card.homework.length ? t("still to do", "करना बाकी") : t("none right now", "अभी कोई नहीं")} onPress={() => router.push("/(parent)/homework")} />
          </View>

          {/* Next fee due */}
          {card.fees && (card.fees.next ? (
            <View style={s.feeCard}>
              <Text style={s.feeTitle}>{card.fees.next.name} · {card.fees.next.status === "overdue" ? t("Overdue", "देय तिथि निकल गई") : t("Due", "देय")}</Text>
              <Text style={s.feeAmount}>{rupees(card.fees.next.balance_paise)}</Text>
              <Text style={s.feeNote}>
                {t("Due on", "देय तिथि")} {fmtDate(card.fees.next.due_on, hi)}
                {card.fees.next.late_fine_paise > 0 ? ` · ${t("late fine", "विलंब शुल्क")} ${rupees(card.fees.next.late_fine_paise)}` : ""}
              </Text>
              <Pressable onPress={() => router.push("/(parent)/fees")} style={({ pressed }) => [s.payBtn, pressed && { opacity: 0.85 }]} accessibilityRole="button">
                <Ionicons name="card" size={18} color={C.white} />
                <Text style={{ color: C.white, fontWeight: "700", fontSize: 16 }}>{t("Pay now", "अभी भुगतान करें")}</Text>
              </Pressable>
            </View>
          ) : (
            <Card style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
              <View style={[s.iconSq, { backgroundColor: "#e3f6ee" }]}><Ionicons name="checkmark-circle" size={24} color="#059669" /></View>
              <Text style={{ fontWeight: "700", color: C.teal, fontSize: 15 }}>{t("All fees paid. Thank you!", "सारी फ़ीस जमा है। धन्यवाद!")}</Text>
            </Card>
          ))}

          <Section title={t("Homework", "गृहकार्य")} right={<Text style={s.link} onPress={() => router.push("/(parent)/homework")}>{t("All →", "सभी →")}</Text>} />
          <Card>
            {card.homework.length === 0 && <Text style={{ color: C.muted }}>{t("No homework right now.", "अभी कोई गृहकार्य नहीं।")}</Text>}
            {card.homework.slice(0, 4).map((h, i) => (
              <View key={h.id} style={[s.row, i > 0 && s.rowLine]}>
                <View style={{ flex: 1 }}>
                  <Text style={s.rowTitle}>{h.subject} · {h.title}</Text>
                  <Text style={s.rowNote}>{h.due_on ? `${t("Due", "अंतिम तिथि")} ${fmtDate(h.due_on, hi)}` : ""}{h.teacher ? ` · ${h.teacher}` : ""}</Text>
                  {h.remark ? <Text style={s.remark} numberOfLines={2}>💬 {h.remark}</Text> : null}
                </View>
                {h.done ? <Pill text={t("Done", "पूरा")} tone="ok" /> : <Pill text={t("Pending", "बाकी")} tone="due" />}
              </View>
            ))}
          </Card>

          <Section title={t("Latest notice", "नई सूचना")} right={<Text style={s.link} onPress={() => router.push("/notices")}>{t("All →", "सभी →")}</Text>} />
          <Card>
            {card.notice ? (
              <Pressable onPress={() => router.push("/notices")}>
                <Text style={s.rowTitle}>{card.notice.title}</Text>
                <Text style={s.rowNote} numberOfLines={3}>{card.notice.body}</Text>
                <Text style={[s.rowNote, { marginTop: 4 }]}>{fmtDate(card.notice.sent_at, hi)}</Text>
              </Pressable>
            ) : (
              <Text style={{ color: C.muted }}>{t("No announcements.", "कोई घोषणा नहीं।")}</Text>
            )}
          </Card>

          {result && (
            <Pressable onPress={() => router.push({ pathname: "/result/[id]", params: { id: result.term_id, name: result.name, child: card.id } })} accessibilityRole="button">
              {({ pressed }) => (
                <Card style={[{ flexDirection: "row", alignItems: "center", gap: 12 }, pressed && { opacity: 0.85 }]}>
                  <View style={[s.iconSq, { backgroundColor: "#ffedd5" }]}><Ionicons name="ribbon" size={22} color="#ea580c" /></View>
                  <View style={{ flex: 1 }}>
                    <Text style={s.rowTitle}>{result.name}</Text>
                    <Text style={s.rowNote}>
                      {Math.round(result.percent * 10) / 10}%{result.rank ? ` · ${t("Rank", "रैंक")} ${result.rank}${result.class_size ? ` / ${result.class_size}` : ""}` : ""}
                    </Text>
                  </View>
                  <Text style={s.link}>{t("View →", "देखें →")}</Text>
                </Card>
              )}
            </Pressable>
          )}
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
          <Ionicons name={icon} size={18} color={tint} />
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

const s = StyleSheet.create({
  hero: { flexDirection: "row", alignItems: "flex-start", gap: 14, backgroundColor: C.primaryXlight, borderRadius: 24, padding: 16, borderWidth: 1, borderColor: C.edge },
  hi: { fontSize: 20, fontWeight: "800", color: C.ink },
  chips: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 8, marginTop: 6 },
  kidChip: { backgroundColor: C.white, borderRadius: 8, borderWidth: 1, borderColor: C.edge, paddingHorizontal: 9, paddingVertical: 3, maxWidth: "100%" },
  kidChipText: { color: C.primaryDark, fontWeight: "700", fontSize: 13 },
  switch: { color: C.primary, fontWeight: "700", fontSize: 13 },
  meta: { fontSize: 14, color: C.muted, marginTop: 6 },
  status: { flexDirection: "row", alignItems: "center", gap: 5, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
  statusText: { fontSize: 12.5, fontWeight: "700" },
  dot: { width: 7, height: 7, borderRadius: 4 },
  sumText: { fontSize: 14.5, color: C.ink },
  tiles: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  tile: { width: "48.5%", flexGrow: 1, backgroundColor: C.white, borderRadius: R.lg, borderWidth: 1, borderColor: C.line, padding: 14 },
  tileIcon: { width: 34, height: 34, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  tileLabel: { flex: 1, fontSize: 12, fontWeight: "800", color: C.muted, textTransform: "uppercase", letterSpacing: 0.5 },
  tileValue: { fontSize: 24, fontWeight: "800", marginTop: 6 },
  tileNote: { fontSize: 12.5, color: C.muted, marginTop: 2 },
  feeCard: { backgroundColor: C.sand, borderRadius: R.xl, borderWidth: 1, borderColor: "#f5d7a1", padding: 16, gap: 4 },
  feeTitle: { fontSize: 15, fontWeight: "700", color: C.ink },
  feeAmount: { fontSize: 30, fontWeight: "800", color: C.ink },
  feeNote: { fontSize: 13, color: C.sandInk },
  payBtn: { marginTop: 10, minHeight: 50, borderRadius: R.md, backgroundColor: C.primary, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 },
  iconSq: { width: 44, height: 44, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  iconBtn: { width: 42, height: 42, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  link: { color: C.primary, fontWeight: "700", fontSize: 14 },
  row: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 10 },
  rowLine: { borderTopWidth: 1, borderTopColor: C.line },
  rowTitle: { fontSize: 15, fontWeight: "700", color: C.ink },
  rowNote: { fontSize: 13, color: C.muted, marginTop: 2 },
  remark: { fontSize: 13, color: "#92400e", marginTop: 3 },
});
