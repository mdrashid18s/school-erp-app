import Ionicons from "@expo/vector-icons/Ionicons";
import { useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Screen } from "@/components/Screen";
import { Text } from "@/components/Text";
import type { Results } from "@/api/types";
import { useAuth } from "@/auth/AuthProvider";
import { Button, Card, ErrorBox, Loading, Pill } from "@/components/ui";
import { PercentRing } from "@/components/PercentRing";
import { useApi } from "@/hooks/useApi";
import { printReportCard, saveReportCard, shareReportCard } from "@/reportCardPdf";
import { band } from "@/scoreBand";
import { useLang } from "@/i18n";
import { familyPath, useFamilyChildId } from "@/parent/ChildProvider";
import { C } from "@/theme";

/** One exam's report card: summary, every subject, the teacher's remark, and "Download PDF". */
export default function ResultDetail() {
  const { t, hi } = useLang();
  // The same API for a student and a parent: the child passed in (from the list or dashboard), else the current one.
  const { id, name, child } = useLocalSearchParams<{ id: string; name?: string; child?: string }>();
  const current = useFamilyChildId();
  const logo = useAuth().school?.logo_url;
  const q = useApi<Results>(id ? familyPath(child || current, `/results?term_id=${id}`) : null);
  const [busy, setBusy] = useState<"save" | "share" | "print" | null>(null);
  const [pdfError, setPdfError] = useState<string | null>(null);
  const [saved, setSaved] = useState<string | null>(null);
  const card = q.data?.card;

  const run = async (what: "save" | "share" | "print") => {
    if (!card || busy) return;
    setBusy(what);
    setPdfError(null);
    setSaved(null);
    try {
      if (what === "save") {
        const name = await saveReportCard(card, logo, hi);
        if (name) setSaved(t(`Saved on your phone as ${name}`, `फ़ोन में ${name} नाम से सेव हुई`));
      } else if (what === "share") await shareReportCard(card, logo);
      else await printReportCard(card, logo);
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      // Closing the folder picker without choosing is not an error.
      if (!/cancel/i.test(msg)) setPdfError(`${t("Could not make the PDF", "PDF नहीं बन पाई")}: ${msg}`);
      if (__DEV__) console.warn("report card pdf", e); // never in a release build's logs
    } finally {
      setBusy(null);
    }
  };
  return (
    <>
      {q.isLoading ? (
        <Loading />
      ) : (
        // The same header as every section: the blue top bar, then the exam's name and one line.
        <Screen title={card?.term.name ?? name ?? t("Result", "परिणाम")} sub={t("Marks in every subject and the report card", "हर विषय के अंक और रिपोर्ट कार्ड")}
          refreshing={q.isRefetching} onRefresh={() => void q.refetch()}>
          {q.errorText && <ErrorBox message={q.errorText} onRetry={q.refetch} />}
          {card && (
            <>
              {/* Compact summary: the percentage in a ring on the left, everything else beside it */}
              <Card style={s.sum}>
                <PercentRing percent={card.percent} size={66} stroke={6} />
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={s.term} numberOfLines={1}>{card.term.name} · {card.year}</Text>
                  {/* Marks, then the class average beside them (in place of the grade) */}
                  <Text style={s.marksLine}>
                    {card.total} / {card.max}
                    {card.class_average !== null ? <Text style={s.note}>  · {t("Class avg", "कक्षा औसत")} {card.class_average}%</Text> : null}
                  </Text>
                  <View style={s.pills}>
                    <Pill text={card.result === "pass" ? t("Pass", "उत्तीर्ण") : card.result === "fail" ? t("Needs improvement", "सुधार की ज़रूरत") : card.result} tone={card.result === "pass" ? "ok" : "bad"} />
                    {card.rank ? <Pill text={t(`Rank ${card.rank}/${card.class_size}`, `रैंक ${card.rank}/${card.class_size}`)} tone="info" /> : null}
                    {card.attendance ? <Pill text={`${t("Present", "उपस्थित")} ${card.attendance.present}/${card.attendance.days}`} tone="plain" /> : null}
                  </View>
                </View>
              </Card>

              <Button title={busy === "save" ? t("Saving PDF…", "PDF सेव हो रही है…") : t("Download report card (PDF)", "रिपोर्ट कार्ड डाउनलोड करें (PDF)")} onPress={() => void run("save")} busy={busy === "save"} disabled={!!busy} />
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
              {pdfError && <ErrorBox message={pdfError} />}

              <Text style={s.h}>{t("Subjects", "विषय")}</Text>
              <Card style={{ paddingVertical: 4 }}>
                {card.subjects.map((sub, i) => {
                  const pct = sub.marks !== null && sub.max ? (sub.marks / sub.max) * 100 : 0;
                  return (
                    <View key={sub.subject_id} style={[s.row, i > 0 && s.line]}>
                      <View style={{ flex: 1 }}>
                        <Text style={s.subject}>{sub.subject}</Text>
                        <View style={s.barBg}><View style={[s.bar, { width: `${Math.min(pct, 100)}%`, backgroundColor: band(pct) }]} /></View>
                      </View>
                      <View style={{ alignItems: "flex-end", minWidth: 70 }}>
                        <Text style={s.marks}>{sub.absent ? "AB" : `${sub.marks ?? "–"}/${sub.max}`}</Text>
                        <Text style={{ color: sub.passed === false ? C.red : C.muted, fontWeight: "700", fontSize: 13 }}>{sub.grade ?? "–"}</Text>
                      </View>
                    </View>
                  );
                })}
              </Card>

              {card.remark ? (
                <Card style={{ backgroundColor: C.primaryXlight, borderColor: C.edge }}>
                  <View style={{ flexDirection: "row", gap: 6, alignItems: "center" }}>
                    <Ionicons name="chatbox-ellipses-outline" size={18} color={C.primaryDark} />
                    <Text style={{ fontWeight: "800", color: C.primaryDark }}>{t("Class teacher's remark", "कक्षा अध्यापक की टिप्पणी")}</Text>
                  </View>
                  <Text style={{ color: C.ink, marginTop: 6, fontSize: 15, lineHeight: 21 }}>{card.remark}</Text>
                </Card>
              ) : null}
            </>
          )}
        </Screen>
      )}
    </>
  );
}

const s = StyleSheet.create({
  sum: { flexDirection: "row", alignItems: "center", gap: 14, paddingVertical: 12, paddingHorizontal: 14 },
  term: { fontSize: 13, fontWeight: "700", color: C.muted },
  marksLine: { fontSize: 18, fontWeight: "800", color: C.ink, marginTop: 1 },
  note: { color: C.muted, fontSize: 13, fontWeight: "600" },
  pills: { flexDirection: "row", gap: 6, marginTop: 6, flexWrap: "wrap" },
  h: { fontSize: 17, fontWeight: "800", color: C.ink, marginTop: 4 },
  row: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 9 },
  line: { borderTopWidth: 1, borderTopColor: C.line },
  subject: { fontSize: 15, fontWeight: "700", color: C.ink },
  marks: { fontSize: 16, fontWeight: "800", color: C.ink },
  barBg: { height: 6, borderRadius: 3, backgroundColor: C.wash, marginTop: 8, overflow: "hidden" },
  bar: { height: 6, borderRadius: 3 },
});
