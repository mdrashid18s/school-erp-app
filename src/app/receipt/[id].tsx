import Ionicons from "@expo/vector-icons/Ionicons";
import { useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { RefreshControl, ScrollView, StyleSheet, View } from "react-native";
import type { Receipt } from "@/api/types";
import { useAuth } from "@/auth/AuthProvider";
import { Text } from "@/components/Text";
import { Button, Card, ErrorBox, Loading, Pill } from "@/components/ui";
import { payMode, rupees } from "@/format";
import { useApi } from "@/hooks/useApi";
import { dateLocale, useLang } from "@/i18n";
import { printReceipt, saveReceipt, shareReceipt } from "@/receiptPdf";
import { C } from "@/theme";

/** One fee receipt, the same rows as the website's, with Download (PDF), Share and Print. */
export default function ReceiptScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t, hi } = useLang();
  const logo = useAuth().school?.logo_url;
  const q = useApi<Receipt>(id ? `/parent/receipts/${id}` : null);
  const [busy, setBusy] = useState<"save" | "share" | "print" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState<string | null>(null);
  const r = q.data;

  const run = async (what: "save" | "share" | "print") => {
    if (!r || busy) return;
    setBusy(what);
    setError(null);
    setSaved(null);
    try {
      if (what === "save") {
        const name = await saveReceipt(r, hi, logo);
        if (name) setSaved(t(`Saved on your phone as ${name}`, `फ़ोन में ${name} नाम से सेव हुई`));
      } else if (what === "share") await shareReceipt(r, hi, logo);
      else await printReceipt(r, hi, logo);
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      if (!/cancel/i.test(msg)) setError(`${t("Could not make the PDF", "PDF नहीं बन पाई")}: ${msg}`);
    } finally {
      setBusy(null);
    }
  };

  if (q.isLoading) return <Loading />;
  return (
    <ScrollView style={{ backgroundColor: C.ground }} contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 32 }}
      refreshControl={<RefreshControl refreshing={q.isRefetching} onRefresh={() => void q.refetch()} colors={[C.primary]} />}>
      {q.errorText && <ErrorBox message={q.errorText} onRetry={q.refetch} />}
      {r && (
        <>
          <Card style={{ gap: 2 }}>
            <View style={{ alignItems: "center", borderBottomWidth: 2, borderBottomColor: C.primary, paddingBottom: 10, marginBottom: 10 }}>
              <Text style={st.school}>{r.school.name}</Text>
              {r.school.address ? <Text style={st.muted}>{r.school.address}</Text> : null}
              {r.school.phone ? <Text style={st.muted}>{r.school.phone}</Text> : null}
              <Text style={st.title}>{t("FEE RECEIPT", "फ़ीस रसीद")}</Text>
              {r.status === "cancelled" && <Pill text={t("Cancelled", "रद्द")} tone="bad" />}
            </View>
            <Row k={t("Receipt no.", "रसीद सं.")} v={r.receipt_no} bold />
            <Row k={t("Date", "तारीख")} v={new Date(r.issued_at).toLocaleString(dateLocale(hi), { day: "2-digit", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" })} />
            <Row k={t("Student", "विद्यार्थी")} v={r.student.name} />
            <Row k={t("Admission no.", "प्रवेश सं.")} v={r.student.admission_no} />
            {r.student.class ? <Row k={t("Class", "कक्षा")} v={r.student.class} /> : null}
            <Row k={t("Paid by", "भुगतान")} v={payMode(r.payment.mode, hi)} />
            {r.payment.reference ? <Row k={t("Reference", "संदर्भ")} v={r.payment.reference} /> : null}

            <View style={st.linesHead}>
              <Text style={st.th}>{t("Fee", "फ़ीस")}</Text>
              <Text style={st.th}>{t("Amount", "राशि")}</Text>
            </View>
            {r.lines.map((l, i) => (
              <View key={i} style={st.lineRow}>
                <Text style={{ flex: 1, color: C.ink, fontSize: 14 }}>{[l.head, l.installment].filter(Boolean).join(" · ")}</Text>
                <Text style={{ color: C.ink, fontSize: 14, fontWeight: "600" }}>{rupees(l.amount_paise)}</Text>
              </View>
            ))}
            <View style={st.totalRow}>
              <Text style={{ fontSize: 16, fontWeight: "800", color: C.ink }}>{t("Total", "कुल")}</Text>
              <Text style={{ fontSize: 20, fontWeight: "800", color: C.ink }}>{rupees(r.total_paise)}</Text>
            </View>
            {r.concession_note ? <Text style={st.muted}>{t("Concession", "रियायत")}: {r.concession_note}</Text> : null}
            {r.status === "cancelled" && r.cancel_reason ? <Text style={{ color: C.red, fontWeight: "700" }}>{t("Cancelled", "रद्द")}: {r.cancel_reason}</Text> : null}
          </Card>

          <Button title={busy === "save" ? t("Saving PDF…", "PDF सेव हो रही है…") : t("Download receipt (PDF)", "रसीद डाउनलोड करें (PDF)")} onPress={() => void run("save")} busy={busy === "save"} disabled={!!busy} />
          <View style={{ flexDirection: "row", gap: 10 }}>
            <Button title={busy === "share" ? t("Opening…", "खुल रहा है…") : t("Share", "शेयर करें")} tone="ghost" onPress={() => void run("share")} busy={busy === "share"} disabled={!!busy} style={{ flex: 1, minHeight: 46 }} />
            <Button title={busy === "print" ? t("Opening…", "खुल रहा है…") : t("Print", "प्रिंट करें")} tone="ghost" onPress={() => void run("print")} busy={busy === "print"} disabled={!!busy} style={{ flex: 1, minHeight: 46 }} />
          </View>
          {saved && (
            <View style={{ backgroundColor: C.tealBg, borderRadius: 12, padding: 12, flexDirection: "row", gap: 8, alignItems: "center" }}>
              <Ionicons name="checkmark-circle" size={20} color={C.teal} />
              <Text style={{ color: C.teal, fontWeight: "700", flex: 1 }}>{saved}</Text>
            </View>
          )}
          {error && <ErrorBox message={error} />}
        </>
      )}
    </ScrollView>
  );
}

function Row({ k, v, bold }: { k: string; v: string; bold?: boolean }) {
  return (
    <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 12, paddingVertical: 4 }}>
      <Text style={{ color: C.muted, fontSize: 14 }}>{k}</Text>
      <Text style={{ color: C.ink, fontSize: 14, fontWeight: bold ? "800" : "600", flexShrink: 1, textAlign: "right" }}>{v}</Text>
    </View>
  );
}

const st = StyleSheet.create({
  school: { fontSize: 18, fontWeight: "800", color: C.primaryDark, textAlign: "center" },
  muted: { fontSize: 13, color: C.muted, textAlign: "center" },
  title: { fontSize: 14, fontWeight: "800", color: C.primary, letterSpacing: 1, marginTop: 8 },
  linesHead: { flexDirection: "row", justifyContent: "space-between", borderBottomWidth: 1, borderBottomColor: C.line, paddingBottom: 6, marginTop: 12 },
  th: { fontSize: 12, fontWeight: "800", color: C.muted, textTransform: "uppercase" },
  lineRow: { flexDirection: "row", gap: 10, paddingVertical: 7, borderBottomWidth: 1, borderBottomColor: C.line },
  totalRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingTop: 10, borderTopWidth: 2, borderTopColor: C.ink, marginTop: 4 },
});
