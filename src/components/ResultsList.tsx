import Ionicons from "@expo/vector-icons/Ionicons";
import { router } from "expo-router";
import { StyleSheet, View } from "react-native";
import { Pressable } from "@/components/Tap";
import type { ResultTerm } from "../api/types";
import { useApi } from "../hooks/useApi";
import { useLang } from "../i18n";
import { familyPath, useFamilyChildId } from "../parent/ChildProvider";
import { C } from "../theme";
import { PercentRing } from "./PercentRing";
import { Screen } from "./Screen";
import { Text } from "./Text";
import { Card, Empty, ErrorBox, fmtDate, Loading, Pill } from "./ui";

/**
 * Results: one card per published exam (Half-yearly, Final…), newest first, with its dates; tap to open the report card.
 * The same screen and the same API for a student and a parent: /family/children/{id}/results (the student's own id,
 * or the parent's current child).
 */
export function ResultsList({ title, sub }: { title: string; sub?: string }) {
  const { t: tr, hi } = useLang();
  const child = useFamilyChildId();
  const q = useApi<{ terms: ResultTerm[] }>(familyPath(child, "/results?list=1"));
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
            disabled={!child}
            accessibilityRole="button"
            accessibilityLabel={`${tr("Open", "खोलें")} ${t.name}`}
          >
            {({ pressed }) => (
              // Compact: name and score on one line, the dates on one line, the tags and View on one line.
              <Card style={[s.card, pressed && { opacity: 0.85 }]}>
                <View style={s.top}>
                  <View style={s.icon}><Ionicons name="ribbon" size={18} color="#d97706" /></View>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                      <Text style={s.name} numberOfLines={1}>{t.name}</Text>
                      {/* "Latest" only when there is more than one result to tell apart */}
                      {i === 0 && terms.length > 1 && <Pill text={tr("Latest", "नवीनतम")} tone="info" />}
                    </View>
                    <Text style={s.meta} numberOfLines={1}>{tr("Session", "सत्र")} {t.year}</Text>
                  </View>
                  {/* The percentage in a circle, filled to the score */}
                  <PercentRing percent={t.percent} />
                </View>

                <View style={s.dates}>
                  <Ionicons name="calendar-outline" size={14} color={C.muted} />
                  <Text style={[s.meta, { flex: 1 }]} numberOfLines={1}>
                    {dates ?? tr("Exam dates not given", "तिथि नहीं दी गई")} · {tr("Out", "जारी")} {fmtDate(t.published_at, hi)}
                  </Text>
                </View>

                <View style={s.foot}>
                  {/* Marks scored out of the marks there were (in place of the grade); the grade when marks are not known */}
                  {t.total != null && t.max ? (
                    <Pill text={`${num(t.total)} / ${num(t.max)}`} tone="plain" />
                  ) : t.grade ? (
                    <Pill text={`${tr("Grade", "ग्रेड")} ${t.grade}`} tone="plain" />
                  ) : null}
                  {t.result ? <Pill text={t.result === "pass" ? tr("Pass", "उत्तीर्ण") : t.result === "fail" ? tr("Fail", "अनुत्तीर्ण") : t.result} tone={t.result === "pass" ? "ok" : "bad"} /> : null}
                  {t.rank ? <Pill text={`${tr("Rank", "रैंक")} ${t.rank}`} tone="plain" /> : null}
                  <Text style={s.open}>{tr("View →", "देखें →")}</Text>
                </View>
              </Card>
            )}
          </Pressable>
        );
      })}
    </Screen>
  );
}

/** 412 or 412.5 (marks can have a half), never 412.50000001. */
const num = (n: number) => String(Math.round(n * 10) / 10);

const s = StyleSheet.create({
  card: { gap: 6, paddingVertical: 11, paddingHorizontal: 12 },
  top: { flexDirection: "row", alignItems: "center", gap: 10 },
  icon: { width: 34, height: 34, borderRadius: 10, backgroundColor: "#fff4e0", alignItems: "center", justifyContent: "center" },
  name: { flexShrink: 1, fontSize: 16, fontWeight: "800", color: C.ink },
  meta: { fontSize: 12.5, color: C.muted },
  dates: { flexDirection: "row", alignItems: "center", gap: 5, paddingLeft: 2 },
  foot: { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 6, borderTopWidth: 1, borderTopColor: C.line, paddingTop: 7 },
  pct: { fontSize: 20, fontWeight: "800" },
  open: { marginLeft: "auto", color: C.primary, fontWeight: "700", fontSize: 13.5 },
});
