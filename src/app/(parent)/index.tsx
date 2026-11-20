import Ionicons from "@expo/vector-icons/Ionicons";
import { router } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { Pressable } from "@/components/Tap";
import { api, ApiError } from "@/api/client";
import type { Entitlements, ParentFees, ParentHome, ParentHomeCard, PayStart } from "@/api/types";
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
      // Announcements are behind the bell in the top bar, Ask the school in My Profile: no buttons here.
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
            {/* This month's fee: Paid, Due (until the 10th) or Overdue (after it), and how long it has been unpaid */}
            {card.fees && (() => {
              const m = monthFee(card.fees, t, hi);
              return <Tile icon="wallet" tint="#d97706" bg="#fff4e0" label={t("Fee", "फ़ीस")} value={m.word} note={m.note} tone={m.tone} onPress={() => router.push("/(parent)/fees")} />;
            })()}
            {card.result !== undefined && (
              <Tile icon="trophy" tint="#ea580c" bg="#ffedd5" label={t("Result", "परिणाम")} value={card.result ? `${Math.round(card.result.percent)}%` : "–"}
                note={card.result ? `${card.result.name}${card.result.rank ? ` · ${t("Rank", "रैंक")} ${card.result.rank}` : ""}` : t("No results yet", "अभी कोई परिणाम नहीं")}
                tone={card.result ? band(card.result.percent) : C.ink} onPress={() => router.push("/(parent)/results")} />
            )}
            {/* Nothing left: "✓ Completed" instead of a 0 */}
            <Tile icon="book" tint="#7c3aed" bg="#f1eafe" label={t("Homework", "गृहकार्य")} value={pending ? String(pending) : `✓ ${t("Completed", "पूरा")}`}
              note={pending ? t("still to do", "करना बाकी") : t("all homework done", "सारा गृहकार्य पूरा")} tone={pending ? C.ink : C.teal} onPress={() => router.push("/(parent)/homework")} />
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
  // Each child's instalments (to pay exactly what is due now) and whether online payment is on.
  const feesQ = useApi<ParentFees>("/parent/fees");
  const ent = useApi<Entitlements>("/me/entitlements");
  const online = ent.data ? ent.data.features.includes("fees.upi_payments") : true;
  const [open, setOpen] = useState(false);
  const [unticked, setUnticked] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const kids = home.children.filter((c) => c.fees);
  const several = kids.length > 1;
  const account = (id: string) => feesQ.data?.children.find((c) => c.student_id === id);
  // "Due now", the same instalments the Fees page ticks to pay: everything overdue, else the next one.
  const dueGroups = (id: string) => {
    const open = (account(id)?.installments ?? []).filter((g) => g.balance_paise > 0);
    const late = open.filter((g) => g.status === "overdue");
    return late.length ? late : open.slice(0, 1);
  };
  const dueNow = (c: ParentHomeCard) => {
    if (account(c.id)) return dueGroups(c.id).reduce((n, g) => n + g.balance_paise, 0);
    const f = c.fees!;
    return f.overdue_paise > 0 ? f.overdue_paise : (f.next?.balance_paise ?? 0);
  };
  // A child can be ticked when something is due and this parent may pay for them.
  const payable = (c: ParentHomeCard) => dueNow(c) > 0 && (account(c.id)?.can_pay ?? true);
  const ticked = (c: ParentHomeCard) => payable(c) && !unticked.has(c.id);
  const toggle = (id: string) =>
    setUnticked((cur) => {
      const nextSet = new Set(cur);
      if (nextSet.has(id)) nextSet.delete(id);
      else nextSet.add(id);
      return nextSet;
    });
  // The amount for the children ticked (all of them at first).
  const total = kids.reduce((n, c) => n + (ticked(c) ? dueNow(c) : 0), 0);

  // Pay what is due now for the ticked children, in one payment (a receipt for each child).
  const pay = async () => {
    const selection = kids.filter(ticked).flatMap((c) => dueGroups(c.id).map((g) => ({ student_id: c.id, installment_id: g.installment_id })));
    if (!online || !feesQ.data || !selection.length) return router.push("/(parent)/fees");
    setBusy(true);
    setError(null);
    try {
      const r = await api<PayStart>("/parent/fees/pay", { body: { selection } });
      router.push({ pathname: "/pay/[id]", params: { id: r.payment_id, url: r.url ?? "", demo: r.simulated ? "1" : "" } });
    } catch (e) {
      setError(e instanceof ApiError ? e.message : t("Payment could not be started. Try again.", "भुगतान शुरू नहीं हो सका। फिर कोशिश करें।"));
    } finally {
      setBusy(false);
    }
  };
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
          {several ? t("Due now · children ticked", "अभी देय · चुने हुए बच्चे") : t("Due now", "अभी देय")}
          {overdue ? ` · ${t("Overdue", "देय तिथि निकल गई")}` : ""}
        </Text>
        {several && (
          <Pressable onPress={() => setOpen((o) => !o)} hitSlop={8} accessibilityRole="button" accessibilityState={{ expanded: open }}
            accessibilityLabel={t("Choose children to pay for", "किन बच्चों की फ़ीस भरनी है, चुनें")} style={s.arrow}>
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
        </View>
        <Pressable onPress={() => void pay()} disabled={busy || (several && total === 0)} accessibilityRole="button"
          style={({ pressed }) => [s.payBtn, pressed && { opacity: 0.85 }, (busy || (several && total === 0)) && { opacity: 0.5 }]}>
          {busy ? <ActivityIndicator size="small" color={C.white} /> : <Ionicons name="card" size={16} color={C.white} />}
          <Text style={{ color: C.white, fontWeight: "700", fontSize: 14 }}>{t("Pay", "भुगतान")} {rupees(total)}</Text>
        </Pressable>
      </View>
      {error && <Text style={[s.feeNote, { color: C.red, marginTop: 4 }]}>⚠ {error}</Text>}

      {/* Each child with a tick (opened by the arrow): untick one to pay for the others only */}
      {several && open && (
        <View style={s.split}>
          {kids.map((c, i) => {
            const f = c.fees!;
            const due = dueNow(c);
            const can = payable(c);
            const on = ticked(c);
            return (
              <Pressable key={c.id} onPress={() => can && toggle(c.id)} disabled={!can} accessibilityRole="checkbox" accessibilityState={{ checked: on, disabled: !can }}
                style={[s.splitRow, i > 0 && { borderTopWidth: 1, borderTopColor: "#f5d7a1" }]}>
                <View style={[s.tick, on && s.tickOn, !can && { opacity: 0.35 }]}>
                  {on && <Ionicons name="checkmark" size={15} color={C.white} />}
                </View>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={s.splitName} numberOfLines={1}>{c.name}{c.class_label ? ` · ${c.class_label}` : ""}</Text>
                  {due > 0 && !can ? (
                    <Text style={[s.feeNote, { color: C.muted }]}>{t("Paid by the other parent", "दूसरे अभिभावक भरते हैं")}</Text>
                  ) : f.overdue_paise > 0 ? (
                    <Text style={[s.feeNote, { color: C.red }]}>{t("Overdue", "देय तिथि निकल गई")} {rupees(f.overdue_paise)}</Text>
                  ) : null}
                </View>
                <View style={{ alignItems: "flex-end" }}>
                  <Text style={[s.splitAmt, { color: due > 0 ? (on ? C.ink : C.muted) : C.teal }]}>{due > 0 ? rupees(due) : `${t("Paid", "जमा")} ✓`}</Text>
                </View>
              </Pressable>
            );
          })}
        </View>
      )}
    </View>
  );
}

/**
 * This month's fee at a glance. Monthly fees fall due on the 10th:
 *  - Paid: nothing unpaid up to this month (the next unpaid instalment is a later month, or there is none);
 *  - Due: this month's instalment is unpaid and its date (the 10th) has not passed — "Due by 10 Nov";
 *  - Overdue: its date has passed (or an earlier month is still unpaid) — "Overdue 9 days".
 */
function monthFee(fees: NonNullable<ParentHomeCard["fees"]>, t: (en: string, hi: string) => string, hi: boolean): { word: string; note: string; tone: string } {
  const next = fees.next;
  const now = new Date();
  const thisMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`; // "2026-11", by the phone's own date
  if (!next || next.due_on.slice(0, 7) > thisMonth) {
    const month = new Date().toLocaleDateString(hi ? "hi-IN" : "en-IN", { month: "long" });
    return { word: `${t("Paid", "जमा")} ✓`, note: t(`${month} fee paid`, `${month} की फ़ीस जमा`), tone: C.teal };
  }
  if (next.status === "overdue" || next.due_on.slice(0, 7) < thisMonth) {
    const days = next.overdue_days || 1;
    return {
      word: t("Overdue", "देय तिथि निकल गई"),
      note: `${t(`${days} day${days === 1 ? "" : "s"} overdue`, `${days} दिन से बकाया`)} · ${rupees(next.balance_paise)}`,
      tone: C.red,
    };
  }
  return { word: t("Due", "बाकी"), note: `${t("Due by", "अंतिम तिथि")} ${fmtDate(next.due_on, hi)} · ${rupees(next.balance_paise)}`, tone: "#b45309" };
}

/** One quick-number tile. `text`: the value is words (a notice title), shown smaller than a number, on the same height. */
function Tile({ icon, tint, bg, label, value, note, onPress, tone = C.ink, text = false }: { icon: Icon; tint: string; bg: string; label: string; value: string; note: string; onPress?: () => void; tone?: string; text?: boolean }) {
  return (
    <Pressable onPress={onPress} disabled={!onPress} style={({ pressed }) => [s.tile, pressed && { opacity: 0.85 }]} accessibilityRole="button" accessibilityLabel={`${label}: ${value}`}>
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 6 }}>
        <Text style={s.tileLabel} numberOfLines={1}>{label}</Text>
        <View style={[s.tileIcon, { backgroundColor: bg }]}>
          <Ionicons name={icon} size={18} color={tint} />
        </View>
      </View>
      {text ? (
        <Text style={[s.tileValue, s.tileValueText]} numberOfLines={1}>{value}</Text>
      ) : (
        <Text style={[s.tileValue, { color: tone }]} numberOfLines={1} adjustsFontSizeToFit>{value}</Text>
      )}
      <Text style={s.tileNote} numberOfLines={1}>{note}</Text>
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
    gap: 4, backgroundColor: C.white, borderRadius: 16, paddingHorizontal: 12, paddingVertical: 12,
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
  // A fixed line height, so a tile with words in it is exactly as tall as one with a number.
  tileValue: { fontSize: 20, lineHeight: 28, fontWeight: "800", marginTop: 4 },
  tileValueText: { fontSize: 15, color: C.ink },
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
  // The tick box beside each child in the Due now card.
  tick: { width: 22, height: 22, borderRadius: 6, borderWidth: 2, borderColor: "#d97706", backgroundColor: C.white, alignItems: "center", justifyContent: "center" },
  tickOn: { backgroundColor: "#d97706" },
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
