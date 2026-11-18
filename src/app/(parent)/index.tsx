import Ionicons from "@expo/vector-icons/Ionicons";
import { router } from "expo-router";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Pressable } from "@/components/Tap";
import type { ParentHome, ParentHomeCard } from "@/api/types";
import { useAuth } from "@/auth/AuthProvider";
import { Screen } from "@/components/Screen";
import { Text } from "@/components/Text";
import { Card, ErrorBox, fmtDate, Initials, Loading } from "@/components/ui";
import { rupees, shortName } from "@/format";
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
  const { current } = useChild();
  const q = useApi<ParentHome>("/parent/home");
  const d = q.data;

  if (q.isLoading) return <Loading />;
  const card = d?.children.find((c) => c.id === current?.id) ?? d?.children[0];
  const att = card?.attendance;
  const result = card?.result ?? null;
  const sunday = new Date().getDay() === 0;
  const closed = d?.school_day ? !d.school_day.is_open || sunday : sunday;
  const closedText = d?.school_day?.holiday ? `${d.school_day.holiday} · ${t("Closed", "बंद")}` : sunday ? t("Sunday · Closed", "रविवार · बंद") : t("Holiday · Closed", "छुट्टी · बंद");
  // "Hello, Rashid" (the first name; the full name when the first name is two letters or fewer, e.g. "Md Ali").
  const parentName = me?.profile?.name ?? "";
  const parentFirst = shortName(parentName);
  // The server's count when it sends one; an older server: the not-done ones among the homework it listed.
  const pending = card ? (card.homework_pending ?? card.homework.filter((h) => !h.done).length) : 0;

  return (
    <Screen
      title={t("Dashboard", "डैशबोर्ड")}
      refreshing={q.isRefetching}
      onRefresh={q.refetch}
      right={
        // Announcements are behind the bell in the top bar, so only Ask the school here.
        <View style={{ flexDirection: "row", gap: 8 }}>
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
          {/* Welcome: the parent's greeting on top; below it, set apart, the child every page is showing. */}
          <View style={s.hero}>
            {/* The greeting sits level with the centre of the DP (as on the student's dashboard) */}
            <View style={s.heroTop}>
              <Initials name={parentName} size={40} />
              <Text style={[s.hi, { flex: 1 }]} numberOfLines={1}>{greeting(t)}, {parentFirst} 👋</Text>
            </View>
            {/* Today's date and status on one line below */}
            <View>
              <View style={[s.chips, { marginLeft: DATE_INDENT }]}>
                <Text style={s.meta}>{new Date().toLocaleDateString(dateLocale(hi), { weekday: "short", day: "numeric", month: "short" })}</Text>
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
                        {shortName(card.name, card.first_name)} {att.today === "absent" ? t("is absent today", "आज अनुपस्थित है") : t("is in school", "स्कूल में है")}
                        {att.marked_at ? ` · ${new Date(att.marked_at).toLocaleTimeString(dateLocale(hi), { hour: "numeric", minute: "2-digit" })}` : ""}
                      </Text>
                    </View>
                  )
                ) : null}
              </View>
            </View>
          </View>

          {/* Fees: the whole family's due, Pay now, and (arrow) each child's due — full width */}
          {card.fees !== undefined && <FamilyFees home={d} />}

          {/* "absent today" only when someone is absent (with more than one child). */}
          {d.children.length > 1 && d.absent_today > 0 && (
            <Card style={{ paddingVertical: 10 }}>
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
            {/* Nothing left: "✓ Completed" instead of a 0 */}
            <Tile icon="book" tint="#7c3aed" bg="#f1eafe" label={t("Homework", "गृहकार्य")} value={pending ? String(pending) : `✓ ${t("Completed", "पूरा")}`}
              note={pending ? t("still to do", "करना बाकी") : t("all homework done", "सारा गृहकार्य पूरा")} tone={pending ? C.ink : C.teal} onPress={() => router.push("/(parent)/homework")} />
          </View>

          {/* The latest result and the latest notice, side by side (compact) */}
          <View style={s.pair}>
            {result && (
              <Pressable onPress={() => router.push({ pathname: "/result/[id]", params: { id: result.term_id, name: result.name, child: card.id } })} accessibilityRole="button"
                style={({ pressed }) => [s.half, s.box, pressed && { opacity: 0.88 }]}>
                <View style={s.halfHead}>
                  <View style={[s.iconSm, { backgroundColor: "#ffedd5" }]}><Ionicons name="ribbon" size={16} color="#ea580c" /></View>
                  <Text style={s.halfLabel} numberOfLines={1}>{t("Latest result", "नया परिणाम")}</Text>
                </View>
                <Text style={[s.feeAmount, { color: band(result.percent) }]} numberOfLines={1}>{Math.round(result.percent * 10) / 10}%</Text>
                <Text style={s.rowNote} numberOfLines={2}>
                  {result.name}{result.rank ? ` · ${t("Rank", "रैंक")} ${result.rank}${result.class_size ? `/${result.class_size}` : ""}` : ""}
                </Text>
                <Text style={[s.link, { marginTop: "auto", paddingTop: 6 }]}>{t("View →", "देखें →")}</Text>
              </Pressable>
            )}

            <Pressable onPress={() => router.push("/notices")} accessibilityRole="button" style={({ pressed }) => [s.half, s.box, pressed && { opacity: 0.88 }]}>
              <View style={s.halfHead}>
                <View style={[s.iconSm, { backgroundColor: "#fdecf0" }]}><Ionicons name="megaphone" size={16} color="#e11d48" /></View>
                <Text style={s.halfLabel} numberOfLines={1}>{t("Latest notice", "नई सूचना")}</Text>
              </View>
              {card.notice ? (
                <>
                  <Text style={s.miniTitle} numberOfLines={2}>{card.notice.title}</Text>
                  <Text style={s.rowNote} numberOfLines={3}>{card.notice.body}</Text>
                  <Text style={[s.rowNote, { fontSize: 12 }]}>{fmtDate(card.notice.sent_at, hi)}</Text>
                </>
              ) : (
                <Text style={s.rowNote}>{t("No announcements.", "कोई घोषणा नहीं।")}</Text>
              )}
              <Text style={[s.link, { marginTop: "auto", paddingTop: 6 }]}>{t("All →", "सभी →")}</Text>
            </Pressable>
          </View>

          {/* Homework, full width, last */}
          <View style={s.box}>
            <View style={s.halfHead}>
              <View style={[s.iconSm, { backgroundColor: "#f1eafe" }]}><Ionicons name="book" size={16} color="#7c3aed" /></View>
              <Text style={s.halfLabel} numberOfLines={1}>{t("Homework", "गृहकार्य")}</Text>
              <Text style={s.link} onPress={() => router.push("/(parent)/homework")}>{t("All →", "सभी →")}</Text>
            </View>
            {card.homework.length === 0 && <Text style={s.rowNote}>{t("No homework right now.", "अभी कोई गृहकार्य नहीं।")}</Text>}
            {card.homework.slice(0, 4).map((h, i) => (
              <View key={h.id} style={[s.hwRow, i > 0 && s.rowLine]}>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={s.miniTitle} numberOfLines={1}>{h.subject} · {h.title}</Text>
                  {h.due_on || h.teacher ? (
                    <Text style={[s.rowNote, { fontSize: 12 }]} numberOfLines={1}>
                      {h.due_on ? `${t("Due", "अंतिम तिथि")} ${fmtDate(h.due_on, hi)}` : ""}{h.due_on && h.teacher ? " · " : ""}{h.teacher ?? ""}
                    </Text>
                  ) : null}
                </View>
                <Text style={[s.miniState, { color: h.done ? C.teal : "#b45309" }]}>{h.done ? `✓ ${t("Done", "पूरा")}` : `⏳ ${t("Pending", "बाकी")}`}</Text>
              </View>
            ))}
          </View>
        </>
      )}
    </Screen>
  );
}

/**
 * Fees for the whole family, full width: the total due across all children, the next due date, Pay now, and an arrow
 * that opens each child's own due.
 */
function FamilyFees({ home }: { home: ParentHome }) {
  const { t, hi } = useLang();
  const [open, setOpen] = useState(false);
  const kids = home.children.filter((c) => c.fees);
  const several = kids.length > 1;
  // "Due now", the same amount the Fees page ticks to pay: what is overdue, else the next instalment.
  const dueNow = (f: NonNullable<ParentHomeCard["fees"]>) => (f.overdue_paise > 0 ? f.overdue_paise : (f.next?.balance_paise ?? 0));
  const total = kids.reduce((n, c) => n + dueNow(c.fees!), 0);
  // The whole year's balance still to pay (all instalments), shown smaller.
  const yearDue = kids.reduce((n, c) => n + (c.fees?.balance_paise ?? 0), 0);
  const overdue = kids.some((c) => (c.fees?.overdue_paise ?? 0) > 0);
  // The earliest next instalment across the children.
  const next = kids
    .map((c) => c.fees?.next)
    .filter((n): n is NonNullable<typeof n> => !!n)
    .sort((a, b) => a.due_on.localeCompare(b.due_on))[0];

  if (yearDue <= 0) {
    return (
      <Card style={{ flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 12 }}>
        <View style={[s.iconSm, { backgroundColor: "#e3f6ee" }]}><Ionicons name="checkmark-circle" size={18} color="#059669" /></View>
        <Text style={{ flex: 1, fontWeight: "700", color: C.teal, fontSize: 14.5 }}>{t("All fees paid. Thank you!", "सारी फ़ीस जमा है। धन्यवाद!")}</Text>
      </Card>
    );
  }

  return (
    <View style={s.feeCard}>
      <View style={s.halfHead}>
        <View style={[s.iconSm, { backgroundColor: "#fff4e0" }]}><Ionicons name="wallet" size={16} color="#d97706" /></View>
        <Text style={[s.halfLabel, overdue && { color: C.red }]} numberOfLines={1}>
          {several ? t("Due now · all children", "अभी देय · सभी बच्चे") : t("Due now", "अभी देय")}
          {overdue ? ` · ${t("Overdue", "देय तिथि निकल गई")}` : ""}
        </Text>
        {several && (
          <Pressable onPress={() => setOpen((o) => !o)} hitSlop={8} accessibilityRole="button" accessibilityState={{ expanded: open }}
            accessibilityLabel={t("Each child's fees", "हर बच्चे की फ़ीस")} style={s.arrow}>
            <Ionicons name={open ? "chevron-up" : "chevron-down"} size={18} color={C.sandInk} />
          </Pressable>
        )}
      </View>

      <View style={{ flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between", gap: 10 }}>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={s.feeAmount} numberOfLines={1} adjustsFontSizeToFit>{rupees(total)}</Text>
          {next ? (
            <Text style={s.feeNote} numberOfLines={1}>
              {t("Next due", "अगली देय तिथि")} {fmtDate(next.due_on, hi)}
              {next.late_fine_paise > 0 ? ` · ${t("late fine", "विलंब शुल्क")} ${rupees(next.late_fine_paise)}` : ""}
            </Text>
          ) : null}
          {yearDue > total ? (
            <Text style={[s.feeNote, { color: C.muted }]} numberOfLines={1}>{t("Year balance", "साल का कुल बकाया")} {rupees(yearDue)}</Text>
          ) : null}
        </View>
        <Pressable onPress={() => router.push("/(parent)/fees")} accessibilityRole="button" style={({ pressed }) => [s.payBtn, pressed && { opacity: 0.85 }]}>
          <Ionicons name="card" size={16} color={C.white} />
          <Text style={{ color: C.white, fontWeight: "700", fontSize: 14 }}>{t("Pay now", "भुगतान करें")}</Text>
        </Pressable>
      </View>

      {/* Each child's due (opened by the arrow) */}
      {several && open && (
        <View style={s.split}>
          {kids.map((c, i) => {
            const f = c.fees!;
            return (
              <View key={c.id} style={[s.splitRow, i > 0 && { borderTopWidth: 1, borderTopColor: "#f5d7a1" }]}>
                <Initials name={c.name} size={28} />
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={s.splitName} numberOfLines={1}>{c.name}{c.class_label ? ` · ${c.class_label}` : ""}</Text>
                  {f.overdue_paise > 0 ? <Text style={[s.feeNote, { color: C.red }]}>{t("Overdue", "देय तिथि निकल गई")} {rupees(f.overdue_paise)}</Text> : null}
                </View>
                <View style={{ alignItems: "flex-end" }}>
                  <Text style={[s.splitAmt, { color: dueNow(f) > 0 ? C.ink : C.teal }]}>{dueNow(f) > 0 ? rupees(dueNow(f)) : t("Paid", "जमा")}</Text>
                  {f.balance_paise > dueNow(f) ? <Text style={[s.feeNote, { color: C.muted, fontSize: 11 }]}>{t("Year", "साल")} {rupees(f.balance_paise)}</Text> : null}
                </View>
              </View>
            );
          })}
        </View>
      )}
    </View>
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

/**
 * The welcome by the time of day on the phone: morning 5–12, afternoon 12–5, evening 5–9, night after 9.
 * (Read when the dashboard renders; pulling to refresh updates it.)
 */
function greeting(t: (en: string, hi: string) => string): string {
  const h = new Date().getHours();
  if (h >= 5 && h < 12) return t("Good morning", "सुप्रभात");
  if (h >= 12 && h < 17) return t("Good afternoon", "शुभ दोपहर");
  if (h >= 17 && h < 21) return t("Good evening", "शुभ संध्या");
  return t("Good night", "शुभ रात्रि");
}

/** Where the date line starts: in from the card's edge (the same as the student's dashboard). */
const DATE_INDENT = 24;

const s = StyleSheet.create({
  // White card with a slim brand-blue edge on the left and a soft shadow: calm and professional.
  hero: {
    // The greeting row (DP + Hello), then the date and status line below.
    gap: 4, backgroundColor: C.white, borderRadius: 16, paddingHorizontal: 12, paddingVertical: 24,
    borderWidth: 1, borderColor: C.line, borderLeftWidth: 4, borderLeftColor: C.primary,
    elevation: 2, shadowColor: "#0b2540", shadowOpacity: 0.06, shadowRadius: 8, shadowOffset: { width: 0, height: 2 },
  },
  heroTop: { flexDirection: "row", alignItems: "center", gap: 12 },
  hi: { fontSize: 17, lineHeight: 22, fontWeight: "800", color: C.ink },
  // Room between the date and the status chip (as on the student's dashboard).
  chips: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", columnGap: 25, rowGap: 6, marginTop: 6 },
  switch: { color: C.primary, fontWeight: "700", fontSize: 12.5 },
  meta: { fontSize: 13, color: C.muted },
  status: { flexDirection: "row", alignItems: "center", gap: 5, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
  statusText: { fontSize: 12.5, fontWeight: "700" },
  dot: { width: 7, height: 7, borderRadius: 4 },
  sumText: { fontSize: 14.5, color: C.ink },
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
  feeCard: { backgroundColor: C.sand, borderRadius: R.lg, borderWidth: 1, borderColor: "#f5d7a1", padding: 12, gap: 4 },
  feeAmount: { fontSize: 22, fontWeight: "800", color: C.ink },
  feeNote: { fontSize: 12, color: C.sandInk },
  payBtn: { flexDirection: "row", gap: 6, minHeight: 40, paddingHorizontal: 16, borderRadius: R.sm, backgroundColor: C.primary, alignItems: "center", justifyContent: "center" },
  arrow: { width: 30, height: 30, borderRadius: 15, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(255,255,255,0.7)", borderWidth: 1, borderColor: "#f5d7a1" },
  split: { marginTop: 8, backgroundColor: "rgba(255,255,255,0.65)", borderRadius: R.md, paddingHorizontal: 10 },
  splitRow: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 8 },
  splitName: { fontSize: 14, fontWeight: "700", color: C.ink },
  splitAmt: { fontSize: 15, fontWeight: "800" },
  hwRow: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 8 },
  miniTitle: { fontSize: 13.5, fontWeight: "700", color: C.ink },
  miniState: { fontSize: 11.5, fontWeight: "700" },
  iconBtn: { width: 42, height: 42, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  link: { color: C.primary, fontWeight: "700", fontSize: 14 },
  row: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 10 },
  rowLine: { borderTopWidth: 1, borderTopColor: C.line },
  rowTitle: { fontSize: 15, fontWeight: "700", color: C.ink },
  rowNote: { fontSize: 13, color: C.muted, marginTop: 2 },
  remark: { fontSize: 13, color: "#92400e", marginTop: 3 },
});
