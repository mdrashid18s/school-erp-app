import Ionicons from "@expo/vector-icons/Ionicons";
import { router } from "expo-router";
import { useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";
import { Pressable } from "@/components/Tap";
import { api, ApiError } from "@/api/client";
import type { ChildFees, Entitlements, FeeGroup, ParentFees, PayStart } from "@/api/types";
import { Screen, Section } from "@/components/Screen";
import { Text } from "@/components/Text";
import { Button, Card, Empty, ErrorBox, fmtDate, Loading, Pill } from "@/components/ui";
import { payMode, rupees, shortName } from "@/format";
import { useApi } from "@/hooks/useApi";
import { useLang } from "@/i18n";
import { useChild } from "@/parent/ChildProvider";
import { C, R } from "@/theme";

const key = (g: FeeGroup) => g.installment_id ?? "none";

/** What a person most likely means to pay now: everything overdue, or if nothing is, the next unpaid instalment (as the website). */
function suggested(groups: FeeGroup[]): string[] {
  const open = groups.filter((g) => g.balance_paise > 0);
  const overdue = open.filter((g) => g.status === "overdue");
  return (overdue.length ? overdue : open.slice(0, 1)).map(key);
}

/**
 * The parent's Fees (the website's ParentFees): the year's progress, what is due with a tick for each instalment and one
 * button to pay it by UPI, every instalment with its status, and the receipts. A parent of several children can also pay
 * for all of them at once (one receipt per child).
 */
export default function Fees() {
  const { t, hi } = useLang();
  const { current } = useChild();
  const q = useApi<ParentFees>("/parent/fees");
  const ent = useApi<Entitlements>("/me/entitlements");
  // Ticked instalments per child; a child not in here yet uses the suggestion.
  const [picked, setPicked] = useState<Record<string, string[]>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const data = q.data;
  const ticks = useMemo(() => {
    const out: Record<string, Set<string>> = {};
    for (const c of data?.children ?? []) out[c.student_id] = new Set(picked[c.student_id] ?? suggested(c.installments));
    return out;
  }, [data, picked]);

  if (q.isLoading) return <Loading />;
  // Online payment is a plan feature. Until it is known, assume on (the server refuses it anyway if it is off).
  const online = ent.data ? ent.data.features.includes("fees.upi_payments") : true;
  const child = data?.children.find((c) => c.student_id === current?.id) ?? data?.children[0];
  const selectedFor = (c: ChildFees) => c.installments.filter((g) => g.balance_paise > 0 && ticks[c.student_id]?.has(key(g))).reduce((n, g) => n + g.balance_paise, 0);
  const payable = (data?.children ?? []).filter((c) => c.can_pay);
  const all = payable.reduce((n, c) => n + selectedFor(c), 0);

  const toggle = (c: ChildFees, id: string) =>
    setPicked((cur) => {
      const now = new Set(ticks[c.student_id]);
      if (now.has(id)) now.delete(id);
      else now.add(id);
      return { ...cur, [c.student_id]: [...now] };
    });

  const pay = async (children: ChildFees[]) => {
    const selection = children.flatMap((c) =>
      c.installments.filter((g) => g.balance_paise > 0 && ticks[c.student_id]?.has(key(g))).map((g) => ({ student_id: c.student_id, installment_id: g.installment_id })),
    );
    if (!selection.length) return;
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

  return (
    <Screen
      title={t("Fees", "फ़ीस")}
      sub={data ? (data.total_due_paise > 0 ? `${t("Total due", "कुल बकाया")}: ${rupees(data.total_due_paise)}` : t("All fees paid", "सारी फ़ीस जमा")) : undefined}
      refreshing={q.isRefetching}
      onRefresh={() => { void q.refetch(); void ent.refetch(); }}
    >
      {q.errorText && <ErrorBox message={q.errorText} onRetry={q.refetch} />}
      {error && <ErrorBox message={error} />}

      {/* Several children: pay what is ticked for all of them at once. */}
      {data && data.children.length > 1 && online && all > 0 && (
        <View style={st.payAll}>
          <Text style={st.payAllTitle}>{t("Pay for all children", "सभी बच्चों की फ़ीस एक साथ")}</Text>
          <Text style={st.muted}>{payable.filter((c) => selectedFor(c) > 0).map((c) => `${shortName(c.name)} ${rupees(selectedFor(c))}`).join(" · ")}</Text>
          <Text style={[st.muted, { fontSize: 12.5 }]}>{t("One payment, a separate receipt for each child.", "एक भुगतान, हर बच्चे की अलग रसीद।")}</Text>
          <Button title={`${t("Pay", "भुगतान करें")} ${rupees(all)} ${t("by UPI", "UPI से")}`} onPress={() => void pay(payable)} busy={busy} style={{ marginTop: 10 }} />
        </View>
      )}

      {child && (
        <>
          {/* The year's progress */}
          <Card>
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "baseline" }}>
              <Text style={{ fontSize: 15, fontWeight: "700", color: C.ink }}>{shortName(child.name)} · {child.year.name}</Text>
              <Text style={{ fontSize: 13, color: C.muted }}>{rupees(child.totals.paid_paise)} / {rupees(child.totals.year_total_paise)}</Text>
            </View>
            {child.totals.year_total_paise > 0 && (
              <View style={st.barBg}>
                <View style={[st.bar, { width: `${Math.min(100, Math.round((child.totals.paid_paise / child.totals.year_total_paise) * 100))}%` }]} />
              </View>
            )}
            <View style={{ flexDirection: "row", gap: 8, marginTop: 12 }}>
              <Mini label={t("Paid", "जमा")} value={rupees(child.totals.paid_paise)} tone={C.teal} />
              <Mini label={t("Due", "बकाया")} value={rupees(child.totals.balance_paise)} tone={child.totals.overdue_paise > 0 ? C.red : C.ink} />
              {child.totals.concession_paise > 0 && <Mini label={t("Concession", "रियायत")} value={rupees(child.totals.concession_paise)} tone={C.primaryDark} />}
            </View>
          </Card>

          {/* Pay now */}
          {child.totals.balance_paise > 0 && (
            <View style={st.payCard}>
              <Text style={st.payTitle}>{t("Pay now", "अभी भुगतान करें")}</Text>
              {child.installments.filter((g) => g.balance_paise > 0).map((g) => {
                const on = ticks[child.student_id]?.has(key(g));
                const canTick = child.can_pay && online;
                return (
                  <Pressable key={key(g)} onPress={() => canTick && toggle(child, key(g))} disabled={!canTick} accessibilityRole="checkbox" accessibilityState={{ checked: !!on, disabled: !canTick }}
                    style={[st.instRow, on && canTick && { borderColor: C.primary, backgroundColor: "#f3f8fd" }]}>
                    {canTick && (
                      <View style={[st.check, on && { backgroundColor: C.primary, borderColor: C.primary }]}>
                        {on && <Ionicons name="checkmark" size={16} color={C.white} />}
                      </View>
                    )}
                    <View style={{ flex: 1 }}>
                      <Text style={st.instName}>{g.name ?? t("Other", "अन्य")}</Text>
                      <Text style={st.heads} numberOfLines={2}>{g.items.filter((i) => i.balance_paise > 0).map((i) => `${i.head} ${rupees(i.balance_paise)}`).join(" · ")}</Text>
                      <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginTop: 4 }}>
                        <Text style={st.due}>{fmtDate(g.due_on, hi)}</Text>
                        <StatusPill g={g} />
                      </View>
                    </View>
                    <Text style={st.amount}>{rupees(g.balance_paise)}</Text>
                  </Pressable>
                );
              })}
              <View style={st.totalRow}>
                <Text style={{ fontSize: 15, fontWeight: "700", color: C.ink }}>{t("Total", "कुल")}</Text>
                <Text style={{ fontSize: 24, fontWeight: "800", color: C.ink }}>{rupees(selectedFor(child))}</Text>
              </View>
              {!child.can_pay ? (
                <Text style={st.note}>{t("You are not set up to pay fees for this child. Please ask the school office.", "इस बच्चे की फ़ीस भरने की अनुमति आपको नहीं है। कृपया स्कूल ऑफ़िस से पूछें।")}</Text>
              ) : !online ? (
                <Text style={st.note}>{t("Online payment is not turned on by the school. Please pay at the school office.", "स्कूल ने ऑनलाइन भुगतान चालू नहीं किया है। कृपया स्कूल ऑफ़िस में फ़ीस जमा करें।")}</Text>
              ) : (
                <>
                  <Button title={`${t("Pay", "भुगतान करें")} ${rupees(selectedFor(child))} ${t("by UPI", "UPI से")}`} onPress={() => void pay([child])} busy={busy} disabled={selectedFor(child) === 0} />
                  <Text style={[st.note, { textAlign: "center" }]}>{t("Pay with any UPI app: Google Pay, PhonePe, Paytm or your bank's app.", "किसी भी UPI ऐप से भुगतान करें: Google Pay, PhonePe, Paytm या बैंक ऐप।")}</Text>
                </>
              )}
            </View>
          )}

          <Section title={t("All instalments", "सभी किश्तें")} />
          <Card style={{ paddingVertical: 4 }}>
            {child.installments.length === 0 && <Empty text={t("No fees set for this year yet.", "इस साल की फ़ीस अभी तय नहीं हुई।")} />}
            {child.installments.map((g, i) => (
              <View key={key(g)} style={[st.listRow, i > 0 && st.line]}>
                <View style={{ flex: 1 }}>
                  <Text style={st.instName}>{g.name ?? t("Other", "अन्य")}</Text>
                  <Text style={st.heads} numberOfLines={2}>{g.items.map((it) => `${it.head} ${rupees(it.amount_paise - it.concession_paise)}`).join(" · ")}</Text>
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginTop: 4, flexWrap: "wrap" }}>
                    <Text style={st.due}>{fmtDate(g.due_on, hi)}</Text>
                    <StatusPill g={g} />
                    {g.status === "paid" && g.receipts.map((r) => (
                      <Text key={r.id} style={st.receiptLink} onPress={() => router.push({ pathname: "/receipt/[id]", params: { id: r.id } })}>{r.receipt_no.split("/").pop()} →</Text>
                    ))}
                  </View>
                </View>
                <Text style={st.amount}>{rupees(g.status === "paid" ? g.net_paise : g.balance_paise)}</Text>
              </View>
            ))}
          </Card>

          <Section title={t("Receipts", "रसीदें")} />
          <Card style={{ paddingVertical: 4 }}>
            {child.receipts.length === 0 && <Empty text={t("No receipts yet.", "अभी कोई रसीद नहीं।")} />}
            {child.receipts.map((r, i) => (
              <Pressable key={r.id} onPress={() => router.push({ pathname: "/receipt/[id]", params: { id: r.id } })} style={[st.listRow, i > 0 && st.line]} accessibilityRole="button">
                <View style={[st.rIcon]}><Ionicons name="receipt" size={20} color="#059669" /></View>
                <View style={{ flex: 1 }}>
                  <Text style={st.instName}>{rupees(r.total_paise)}</Text>
                  <Text style={st.heads}>{r.receipt_no} · {fmtDate(r.issued_at, hi)} · {payMode(r.mode, hi)}</Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color={C.muted} />
              </Pressable>
            ))}
          </Card>
        </>
      )}
      {data && !child && <Card><Empty text={t("No fee account found.", "कोई फ़ीस खाता नहीं मिला।")} /></Card>}
    </Screen>
  );
}

function StatusPill({ g }: { g: FeeGroup }) {
  const { t } = useLang();
  if (g.status === "paid") return <Pill text={t("Paid", "जमा")} tone="ok" />;
  if (g.status === "overdue") return <Pill text={`${t("Overdue", "देर")} ${g.overdue_days} ${t("days", "दिन")}`} tone="bad" />;
  return <Pill text={g.paid_paise > 0 ? `${t("Part paid", "आंशिक जमा")}` : t("Upcoming", "आने वाली")} tone="plain" />;
}

function Mini({ label, value, tone }: { label: string; value: string; tone: string }) {
  return (
    <View style={{ flex: 1, backgroundColor: C.wash, borderRadius: R.md, padding: 10 }}>
      <Text style={{ fontSize: 12, color: C.muted, fontWeight: "600" }}>{label}</Text>
      <Text style={{ fontSize: 16, fontWeight: "800", color: tone }} numberOfLines={1} adjustsFontSizeToFit>{value}</Text>
    </View>
  );
}

const st = StyleSheet.create({
  muted: { color: C.muted, fontSize: 14 },
  payAll: { backgroundColor: C.sand, borderRadius: R.xl, borderWidth: 1.5, borderColor: "#f2c879", padding: 16, gap: 3 },
  payAllTitle: { fontSize: 16, fontWeight: "800", color: C.ink },
  barBg: { height: 8, borderRadius: 4, backgroundColor: "#eef3f9", marginTop: 10, overflow: "hidden" },
  bar: { height: 8, borderRadius: 4, backgroundColor: "#10b981" },
  payCard: { backgroundColor: C.white, borderRadius: R.xl, borderWidth: 2, borderColor: C.amber, padding: 14, gap: 8 },
  payTitle: { fontSize: 17, fontWeight: "800", color: C.ink, marginBottom: 2 },
  instRow: { flexDirection: "row", alignItems: "center", gap: 12, borderWidth: 1, borderColor: C.line, borderRadius: R.md, padding: 12, backgroundColor: C.white },
  check: { width: 24, height: 24, borderRadius: 6, borderWidth: 2, borderColor: C.edge, alignItems: "center", justifyContent: "center" },
  instName: { fontSize: 15, fontWeight: "700", color: C.ink },
  heads: { fontSize: 12.5, color: C.muted, marginTop: 2, lineHeight: 17 },
  due: { fontSize: 12.5, color: C.muted, fontWeight: "600" },
  amount: { fontSize: 16, fontWeight: "800", color: C.ink },
  totalRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "baseline", borderTopWidth: 1, borderTopColor: C.line, paddingTop: 10, marginTop: 2 },
  note: { fontSize: 13, color: C.muted, lineHeight: 19 },
  listRow: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 12 },
  line: { borderTopWidth: 1, borderTopColor: C.line },
  receiptLink: { fontSize: 12.5, color: C.primary, fontWeight: "700" },
  rIcon: { width: 40, height: 40, borderRadius: 12, backgroundColor: "#e3f6ee", alignItems: "center", justifyContent: "center" },
});
