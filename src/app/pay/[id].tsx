import Ionicons from "@expo/vector-icons/Ionicons";
import { useQueryClient } from "@tanstack/react-query";
import { router, useLocalSearchParams } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { useEffect, useRef, useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { Pressable } from "@/components/Tap";
import { api, ApiError } from "@/api/client";
import type { Payment } from "@/api/types";
import { Text } from "@/components/Text";
import { Button, Card, ErrorBox, Loading, Pill } from "@/components/ui";
import { rupees } from "@/format";
import { useApi } from "@/hooks/useApi";
import { useLang } from "@/i18n";
import { C, R } from "@/theme";

/**
 * Paying fees online. With the school's payment provider the UPI payment page opens in the phone's browser and this
 * screen keeps checking until the payment is confirmed; then it shows the receipts. Without one (demo school) a
 * "Pay now (demo)" button stands in for the provider, as on the website.
 */
export default function PayScreen() {
  const { id, url, demo } = useLocalSearchParams<{ id: string; url?: string; demo?: string }>();
  const { t } = useLang();
  const qc = useQueryClient();
  // Ask again every 4 seconds only while the payment is still being made.
  const q = useApi<Payment>(id ? `/parent/fees/payments/${id}` : null, { poll: (d) => (!d || d.status === "pending" ? 4000 : false) });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const opened = useRef(false);
  const p = q.data;
  const done = p?.status === "captured";
  const failed = p?.status === "failed" || p?.status === "expired";

  const openPage = async () => {
    if (!url) return;
    await WebBrowser.openBrowserAsync(url).catch(() => setError(t("Could not open the payment page.", "भुगतान पेज नहीं खुला।")));
    void q.refetch();
  };

  // The provider's page opens by itself once.
  useEffect(() => {
    if (url && !opened.current && p?.status === "pending") {
      opened.current = true;
      void openPage();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [url, p?.status]);

  // When paid: the fee pages and the dashboard show the new balance.
  useEffect(() => {
    if (done) {
      void qc.invalidateQueries({ queryKey: ["/parent/fees"] });
      void qc.invalidateQueries({ queryKey: ["/parent/home"] });
    }
  }, [done, qc]);

  const confirmDemo = async () => {
    setBusy(true);
    setError(null);
    try {
      await api(`/parent/fees/payments/${id}/confirm`, { method: "POST", body: {} });
      await q.refetch();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : t("Payment failed. Try again.", "भुगतान नहीं हुआ। फिर कोशिश करें।"));
    } finally {
      setBusy(false);
    }
  };

  if (q.isLoading) return <Loading />;

  return (
    <ScrollView style={{ backgroundColor: C.ground }} contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 32 }}>
      {q.errorText && <ErrorBox message={q.errorText} onRetry={q.refetch} />}
      {p && done && (
        <Card style={{ alignItems: "center", paddingVertical: 24 }}>
          <View style={[st.big, { backgroundColor: "#e3f6ee" }]}><Ionicons name="checkmark-circle" size={48} color="#059669" /></View>
          <Text style={st.title}>{t("Payment received", "भुगतान मिल गया")}</Text>
          <Text style={st.amount}>{rupees(p.amount_paise)}</Text>
          <Text style={st.muted}>{t("Thank you! The receipt is below and also sent on WhatsApp.", "धन्यवाद! रसीद नीचे है और WhatsApp पर भी भेजी गई है।")}</Text>
        </Card>
      )}
      {p && done && p.receipts.map((r) => (
        <Pressable key={r.id} onPress={() => router.push({ pathname: "/receipt/[id]", params: { id: r.id } })} accessibilityRole="button">
          <Card style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
            <View style={st.rIcon}><Ionicons name="receipt" size={20} color="#059669" /></View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 15, fontWeight: "700", color: C.ink }}>{r.receipt_no}</Text>
              <Text style={st.muted}>{rupees(r.total_paise)}</Text>
            </View>
            <Text style={{ color: C.primary, fontWeight: "700" }}>{t("View →", "देखें →")}</Text>
          </Card>
        </Pressable>
      ))}

      {p && failed && (
        <Card style={{ alignItems: "center", paddingVertical: 24 }}>
          <View style={[st.big, { backgroundColor: "#fdecec" }]}><Ionicons name="close-circle" size={48} color={C.red} /></View>
          <Text style={st.title}>{t("Payment not completed", "भुगतान पूरा नहीं हुआ")}</Text>
          <Text style={st.muted}>{t("No money was taken for this attempt. You can try again from Fees.", "इस कोशिश में कोई पैसा नहीं कटा। फ़ीस पेज से फिर कोशिश करें।")}</Text>
        </Card>
      )}

      {p && !done && !failed && (
        <Card style={{ alignItems: "center", paddingVertical: 22, gap: 6 }}>
          {demo ? <Pill text={t("Demo payment", "डेमो भुगतान")} tone="due" /> : <Pill text={t("Waiting for payment", "भुगतान की प्रतीक्षा")} tone="info" />}
          <Text style={st.amount}>{rupees(p.amount_paise)}</Text>
          {demo ? (
            <>
              <Text style={[st.muted, { textAlign: "center" }]}>{t("This school uses the demo payment. Pressing the button marks the fee as paid, like a real UPI payment would.", "यह स्कूल डेमो भुगतान इस्तेमाल करता है। बटन दबाने पर फ़ीस जमा मानी जाएगी, जैसे असली UPI भुगतान से।")}</Text>
              {error && <ErrorBox message={error} />}
              <Button title={t("Pay now (demo)", "अभी भुगतान करें (डेमो)")} onPress={() => void confirmDemo()} busy={busy} style={{ alignSelf: "stretch", marginTop: 8 }} />
            </>
          ) : (
            <>
              <Text style={[st.muted, { textAlign: "center" }]}>{t("Finish the payment in your UPI app. This page updates by itself once it is done.", "UPI ऐप में भुगतान पूरा करें। भुगतान होते ही यह पेज अपने-आप बदल जाएगा।")}</Text>
              {error && <ErrorBox message={error} />}
              {url ? <Button title={t("Open payment page", "भुगतान पेज खोलें")} onPress={() => void openPage()} style={{ alignSelf: "stretch", marginTop: 8 }} /> : null}
              <Button title={t("I have paid — check now", "मैंने भुगतान कर दिया — अभी जाँचें")} tone="ghost" onPress={() => void q.refetch()} busy={q.isRefetching} style={{ alignSelf: "stretch" }} />
            </>
          )}
        </Card>
      )}

      <Button title={t("Back to fees", "फ़ीस पर वापस")} tone="ghost" onPress={() => (router.canGoBack() ? router.back() : router.replace("/(parent)/fees"))} />
    </ScrollView>
  );
}

const st = StyleSheet.create({
  big: { width: 80, height: 80, borderRadius: 40, alignItems: "center", justifyContent: "center", marginBottom: 10 },
  title: { fontSize: 20, fontWeight: "800", color: C.ink },
  amount: { fontSize: 32, fontWeight: "800", color: C.ink, marginVertical: 4 },
  muted: { fontSize: 14, color: C.muted, lineHeight: 20, textAlign: "center" },
  rIcon: { width: 40, height: 40, borderRadius: R.md, backgroundColor: "#e3f6ee", alignItems: "center", justifyContent: "center" },
});
