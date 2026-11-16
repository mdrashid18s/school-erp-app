import Ionicons from "@expo/vector-icons/Ionicons";
import { router } from "expo-router";
import { Pressable, StyleSheet, View } from "react-native";
import type { ResultTerm } from "../api/types";
import { useApi } from "../hooks/useApi";
import { useLang } from "../i18n";
import { band } from "../scoreBand";
import { C } from "../theme";
import { Screen } from "./Screen";
import { Text } from "./Text";
import { Card, Empty, ErrorBox, fmtDate, Loading, Pill } from "./ui";

/**
 * Results: one card per published exam (Half-yearly, Final…), newest first, with its dates; tap to open the report card.
 * The student's own (`child` empty) or, for a parent, one child's.
 */
export function ResultsList({ title, sub, child }: { title: string; sub?: string; child?: string | null }) {
  const { t: tr, hi } = useLang();
  const path = child === undefined ? "/student/results?list=1" : child ? `/parent/children/${child}/results?list=1` : null;
  const q = useApi<{ terms: ResultTerm[] }>(path);
  if (q.isLoading) return <Loading />;
  const terms = q.data?.terms ?? [];
  const count = terms.length ? `${terms.length} ${tr(terms.length > 1 ? "exams published" : "exam published", "परीक्षा परिणाम जारी")}` : undefined;

  return (
    <Screen title={title} sub={[sub, count].filter(Boolean).join(" · ") || undefined} refreshing={q.isRefetching} onRefresh={q.refetch}>
      {q.errorText && <ErrorBox message={q.errorText} onRetry={q.refetch} />}
      {terms.length === 0 && !q.errorText && <Card><Empty text={tr("No results have been published yet.", "अभी कोई परिणाम जारी नहीं हुआ है।")} /></Card>}
      {terms.map((t, i) => {
        const dates = t.starts_on ? (t.ends_on && t.ends_on !== t.starts_on ? `${fmtDate(t.starts_on, hi)} – ${fmtDate(t.ends_on, hi)}` : fmtDate(t.starts_on, hi)) : null;
        return (
          <Pressable
            key={t.id}
            onPress={() => router.push({ pathname: "/result/[id]", params: { id: t.id, name: t.name, ...(child ? { child } : {}) } })}
            accessibilityRole="button"
            accessibilityLabel={`${tr("Open", "खोलें")} ${t.name}`}
          >
            {({ pressed }) => (
              <Card style={[{ gap: 10 }, pressed && { opacity: 0.85 }]}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                  <View style={s.icon}><Ionicons name="ribbon" size={22} color="#d97706" /></View>
                  <View style={{ flex: 1 }}>
                    <Text style={s.name}>{t.name}</Text>
                    <Text style={s.meta}>{tr("Session", "सत्र")} {t.year}</Text>
                  </View>
                  {i === 0 && <Pill text={tr("Latest", "नवीनतम")} tone="info" />}
                </View>

                <View style={s.dates}>
                  <Ionicons name="calendar-outline" size={16} color={C.muted} />
                  <Text style={s.meta}>{dates ? `${tr("Exam", "परीक्षा")}: ${dates}` : tr("Exam dates not given", "परीक्षा की तिथि नहीं दी गई")}</Text>
                </View>
                <Text style={[s.meta, { marginTop: -4 }]}>{tr("Result out on", "परिणाम जारी")} {fmtDate(t.published_at, hi)}</Text>

                <View style={s.foot}>
                  <Text style={[s.pct, { color: t.percent !== null ? band(t.percent) : C.muted }]}>{t.percent !== null ? `${Math.round(t.percent * 10) / 10}%` : "–"}</Text>
                  {t.grade ? <Pill text={`${tr("Grade", "ग्रेड")} ${t.grade}`} tone="plain" /> : null}
                  {t.result ? <Pill text={t.result === "pass" ? tr("Pass", "उत्तीर्ण") : t.result === "fail" ? tr("Fail", "अनुत्तीर्ण") : t.result} tone={t.result === "pass" ? "ok" : "bad"} /> : null}
                  {t.rank ? <Pill text={`${tr("Rank", "रैंक")} ${t.rank}`} tone="plain" /> : null}
                  <Text style={s.open}>{tr("View result →", "परिणाम देखें →")}</Text>
                </View>
              </Card>
            )}
          </Pressable>
        );
      })}
    </Screen>
  );
}

const s = StyleSheet.create({
  icon: { width: 42, height: 42, borderRadius: 12, backgroundColor: "#fff4e0", alignItems: "center", justifyContent: "center" },
  name: { fontSize: 18, fontWeight: "800", color: C.ink },
  meta: { fontSize: 13.5, color: C.muted },
  dates: { flexDirection: "row", alignItems: "center", gap: 6 },
  foot: { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 8, borderTopWidth: 1, borderTopColor: C.line, paddingTop: 10 },
  pct: { fontSize: 22, fontWeight: "800" },
  open: { marginLeft: "auto", color: C.primary, fontWeight: "700", fontSize: 14 },
});
