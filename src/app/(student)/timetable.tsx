import Ionicons from "@expo/vector-icons/Ionicons";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Pressable } from "@/components/Tap";
import { Text } from "@/components/Text";
import type { StudentHome, Week } from "@/api/types";
import { Screen } from "@/components/Screen";
import { Card, clock, Empty, ErrorBox, Loading, Pill } from "@/components/ui";
import { useApi } from "@/hooks/useApi";
import { useLang } from "@/i18n";
import { C } from "@/theme";

const DAYS: [string, string][] = [["Mon", "सोम"], ["Tue", "मंगल"], ["Wed", "बुध"], ["Thu", "गुरु"], ["Fri", "शुक्र"], ["Sat", "शनि"], ["Sun", "रवि"]];

/** Timetable: one day at a time (today first), each period as a card. Sunday and holidays show "School closed". */
export default function TimetableScreen() {
  const { t, hi } = useLang();
  const q = useApi<Week>("/student/timetable");
  const home = useApi<StudentHome>("/student/home");
  const [day, setDay] = useState<number | null>(null);
  if (q.isLoading) return <Loading />;
  const w = q.data;
  // 1 = Monday … 7 = Sunday (ISO), from the server; the phone's clock if the server has not answered.
  const jsDay = new Date().getDay();
  const today = w?.today ?? (jsDay === 0 ? 7 : jsDay);
  const d = day ?? today;
  const todayClosed = today === 7 || home.data?.school_day.is_open === false;
  const closed = d === 7 || (d === today && todayClosed);
  const now = new Date();
  const mins = now.getHours() * 60 + now.getMinutes();
  const toMin = (x: string) => { const [h, m] = x.split(":").map(Number); return h * 60 + m; };
  const holiday = d === today && d !== 7 ? home.data?.school_day.holiday : null;

  return (
    <Screen
      title={t("Timetable", "समय-सारणी")}
      // What the page is, then (on a school day) how many periods and from when to when.
      sub={`${t("Your class's periods for each day", "हर दिन की आपकी कक्षा के पीरियड")}${w && w.periods.length ? ` · ${w.periods.length} ${t("periods", "पीरियड")} · ${clock(w.periods[0].starts_at)} – ${clock(w.periods[w.periods.length - 1].ends_at)}` : ""}`}
      refreshing={q.isRefetching}
      onRefresh={() => { void q.refetch(); void home.refetch(); }}
    >
      {q.errorText && <ErrorBox message={q.errorText} onRetry={q.refetch} />}
      <View style={s.days}>
        {DAYS.map((name, i) => {
          const n = i + 1;
          const on = d === n;
          const isToday = n === today;
          const off = n === 7;
          return (
            <Pressable
              key={name[0]}
              onPress={() => setDay(n)}
              style={[s.day, off && !on && { backgroundColor: C.wash }, on && { backgroundColor: off || (isToday && todayClosed) ? C.red : C.primary, borderColor: "transparent" }]}
              accessibilityRole="tab"
              accessibilityState={{ selected: on }}
            >
              <Text style={{ color: on ? C.white : off ? C.red : C.ink, fontWeight: "800", fontSize: 13 }}>{name[hi ? 1 : 0]}</Text>
              {isToday && <View style={[s.dot, { backgroundColor: on ? C.white : todayClosed ? C.red : C.primary }]} />}
            </Pressable>
          );
        })}
      </View>

      {closed ? (
        <Card style={s.closed}>
          <View style={s.closedIcon}>
            <Ionicons name="moon" size={30} color={C.red} />
          </View>
          <Text style={s.closedTitle}>{t("School closed", "स्कूल बंद")}</Text>
          <Text style={s.closedText}>
            {holiday ? holiday : d === 7 ? t("Sunday is a holiday. No classes today.", "रविवार की छुट्टी है। आज कोई कक्षा नहीं।") : t("Today is a holiday. No classes.", "आज छुट्टी है। कोई कक्षा नहीं।")}
          </Text>
        </Card>
      ) : (
        <>
          {w && w.slots.length === 0 && <Card><Empty text={t("Your timetable has not been made yet.", "आपकी समय-सारणी अभी नहीं बनी है।")} /></Card>}
          {w?.periods.map((p) => {
            const slot = w.slots.find((x) => x.weekday === d && x.period_no === p.period_no);
            const live = d === today && mins >= toMin(p.starts_at) && mins < toMin(p.ends_at);
            return (
              <Card key={p.period_no} style={[{ flexDirection: "row", alignItems: "center", gap: 14, paddingVertical: 12 }, live && { borderColor: C.primary, borderWidth: 2 }]}>
                <View style={s.period}>
                  <Text style={{ color: C.primary, fontWeight: "800" }}>P{p.period_no}</Text>
                  <Text style={s.time}>{clock(p.starts_at)}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={s.subject}>{slot?.subject ?? t("Free", "खाली")}</Text>
                  <Text style={s.meta}>{[slot?.substitute ? `${slot.substitute} (${t("substitute", "बदले में")})` : slot?.staff, slot?.room, `${clock(p.starts_at)} – ${clock(p.ends_at)}`].filter(Boolean).join(" · ")}</Text>
                </View>
                {live && <Pill text={t("Now", "अभी")} tone="info" />}
              </Card>
            );
          })}
        </>
      )}
    </Screen>
  );
}

const s = StyleSheet.create({
  days: { flexDirection: "row", gap: 5 },
  day: { flex: 1, minHeight: 48, borderRadius: 12, backgroundColor: C.white, borderWidth: 1, borderColor: C.line, alignItems: "center", justifyContent: "center" },
  dot: { width: 5, height: 5, borderRadius: 3, marginTop: 3 },
  period: { width: 56, alignItems: "center", backgroundColor: C.primaryXlight, borderRadius: 12, paddingVertical: 8 },
  time: { color: C.muted, fontSize: 12, marginTop: 2 },
  subject: { fontSize: 16, fontWeight: "700", color: C.ink },
  meta: { fontSize: 13, color: C.muted, marginTop: 2 },
  closed: { alignItems: "center", paddingVertical: 28 },
  closedIcon: { width: 64, height: 64, borderRadius: 32, backgroundColor: "#fdecec", alignItems: "center", justifyContent: "center", marginBottom: 12 },
  closedTitle: { fontSize: 20, fontWeight: "800", color: C.ink },
  closedText: { fontSize: 14, color: C.muted, marginTop: 4, textAlign: "center" },
});
