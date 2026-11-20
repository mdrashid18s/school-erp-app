import Ionicons from "@expo/vector-icons/Ionicons";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Pressable } from "@/components/Tap";
import { api, ApiError } from "@/api/client";
import type { AttendanceMonth } from "@/api/types";
import { Screen } from "@/components/Screen";
import { Text, TextInput } from "@/components/Text";
import { Button, Card, ErrorBox, Loading } from "@/components/ui";
import { shiftMonth, thisMonth } from "@/format";
import { useApi } from "@/hooks/useApi";
import { dateLocale, useLang } from "@/i18n";
import { familyPath, useChild } from "@/parent/ChildProvider";
import { C, R } from "@/theme";

// The calendar's day colours, as on the website (P present, A absent, L late, HD half day, LV leave, H holiday);
// the colour alone shows the status, no letter.
const CELL: Record<string, [string, string]> = {
  P: ["#e3f6ee", "#047857"], A: ["#fdecec", C.red], L: [C.sand, C.sandInk], HD: [C.sand, C.sandInk], LV: [C.primaryXlight, C.primaryDark],
  H: [C.wash, C.muted], F: [C.white, "#9aa4b2"], "": [C.white, C.muted],
};

/** The parent's Attendance (the website's ChildAttendance): summary, the month's calendar, and a reason for each absence. */
export default function ParentAttendance() {
  const { t, hi } = useLang();
  const { current } = useChild();
  const [month, setMonth] = useState(thisMonth());
  const q = useApi<AttendanceMonth>(familyPath(current?.id ?? null, `/attendance?month=${month}`), { keepPrevious: true });
  const d = q.data;

  if (q.isLoading && !d) return <Loading />;
  const s = d?.summary;
  const heads = [1, 2, 3, 4, 5, 6, 7].map((w) => new Date(2024, 0, w).toLocaleDateString(dateLocale(hi), { weekday: "narrow" }));
  const title = new Date(`${month}-01T00:00:00`).toLocaleDateString(dateLocale(hi), { month: "long", year: "numeric" });
  const atLatest = month >= thisMonth();
  const status: Record<string, string> = {
    P: t("Present", "उपस्थित"), A: t("Absent", "अनुपस्थित"), L: t("Late", "देर से"), HD: t("Half day", "आधा दिन"), LV: t("Leave", "छुट्टी"), H: t("Holiday", "छुट्टी"),
  };

  return (
    <Screen title={t("Attendance", "उपस्थिति")} sub={t("Every school day, and a reason for each absence", "हर स्कूल का दिन, और हर अनुपस्थिति का कारण")} refreshing={q.isRefetching} onRefresh={q.refetch}>
      {q.errorText && <ErrorBox message={q.errorText} onRetry={q.refetch} />}
      {s && (
        <View style={{ flexDirection: "row", gap: 8 }}>
          <Tile icon="trending-up" tint="#059669" bg="#e3f6ee" label={t("This session", "इस सत्र")} value={s.session_percent === null ? "–" : `${s.session_percent}%`} />
          <Tile icon="calendar" tint={C.primary} bg={C.primaryXlight} label={t("This month", "इस महीने")} value={`${s.month_present}/${s.month_days}`} />
          <Tile icon="close-circle" tint={C.red} bg="#fdecec" label={t("Absent days", "अनुपस्थित दिन")} value={String(s.absent_days)} />
        </View>
      )}

      <Card>
        <View style={st.monthBar}>
          <Pressable onPress={() => setMonth(shiftMonth(month, -1))} style={st.navBtn} accessibilityLabel={t("Previous month", "पिछला महीना")} hitSlop={6}>
            <Ionicons name="chevron-back" size={20} color={C.ink} />
          </Pressable>
          <Text style={st.monthTitle}>{title}</Text>
          <Pressable onPress={() => setMonth(shiftMonth(month, 1))} disabled={atLatest} style={[st.navBtn, atLatest && { opacity: 0.35 }]} accessibilityLabel={t("Next month", "अगला महीना")} hitSlop={6}>
            <Ionicons name="chevron-forward" size={20} color={C.ink} />
          </Pressable>
        </View>
        {d && (
          <View style={[st.grid, q.isPlaceholderData && { opacity: 0.4 }]}>
            {heads.map((h, i) => <Text key={`h${i}`} style={st.head}>{h}</Text>)}
            {Array.from({ length: (d.days[0]?.weekday ?? 1) - 1 }).map((_, i) => <View key={`pad${i}`} style={st.cellBox} />)}
            {d.days.map((day) => {
              const [bg, fg] = CELL[day.code] ?? CELL[""];
              // Only the colour says the day's status (no letter); the word stays for screen readers.
              const word = status[day.code];
              return (
                <View key={day.date} style={st.cellBox}>
                  <View style={[st.cell, { backgroundColor: bg }]} accessibilityLabel={word ? `${day.day}: ${word}` : String(day.day)}>
                    <Text style={[st.dayNum, { color: fg }]}>{day.day}</Text>
                  </View>
                </View>
              );
            })}
          </View>
        )}
        <View style={st.legend}>
          {(["P", "A", "L", "H"] as const).map((k) => (
            <View key={k} style={{ flexDirection: "row", alignItems: "center", gap: 5 }}>
              <View style={[st.swatch, { backgroundColor: CELL[k][0], borderColor: CELL[k][1] }]} />
              <Text style={{ fontSize: 12, color: C.muted }}>{status[k]}</Text>
            </View>
          ))}
        </View>
      </Card>

      {d && d.absences.length > 0 && (
        <>
          <Text style={st.section}>{t("Absences this month", "इस महीने की अनुपस्थिति")}</Text>
          {d.absences.map((a) => <Absence key={a.date} date={a.date} note={a.note} childId={current!.id} onDone={() => void q.refetch()} />)}
        </>
      )}
      {s?.last_absent ? <Text style={{ color: C.muted, fontSize: 13 }}>{t("Last absent", "पिछली अनुपस्थिति")}: {new Date(s.last_absent).toLocaleDateString(dateLocale(hi), { day: "2-digit", month: "short" })}</Text> : null}
    </Screen>
  );
}

function Tile({ icon, tint, bg, label, value }: { icon: keyof typeof Ionicons.glyphMap; tint: string; bg: string; label: string; value: string }) {
  return (
    <View style={st.tile}>
      <View style={[st.tileIcon, { backgroundColor: bg }]}><Ionicons name={icon} size={18} color={tint} /></View>
      <Text style={[st.tileValue, { color: tint === C.primary ? C.ink : tint }]} numberOfLines={1} adjustsFontSizeToFit>{value}</Text>
      <Text style={st.tileLabel} numberOfLines={1}>{label}</Text>
    </View>
  );
}

/** One absence; the parent can send a reason once (it goes to the class teacher as "Parent: …"). */
function Absence({ date, note, childId, onDone }: { date: string; note: string | null; childId: string; onDone: () => void }) {
  const { t, hi } = useLang();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fromParent = !!note?.startsWith("Parent:");
  const label = new Date(date).toLocaleDateString(dateLocale(hi), { weekday: "short", day: "numeric", month: "short" });

  const send = async () => {
    if (text.trim().length < 3 || !/\p{L}{2}/u.test(text)) return setError(t("Write the reason in words (at least 3 letters).", "कारण शब्दों में लिखें (कम से कम 3 अक्षर)।"));
    setBusy(true);
    setError(null);
    try {
      await api(`/parent/children/${childId}/attendance-note`, { body: { date, note: text.trim() } });
      setOpen(false);
      setText("");
      onDone();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : t("Could not send.", "भेजा नहीं जा सका।"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card style={{ borderLeftWidth: 4, borderLeftColor: "#f19c95" }}>
      <Text style={{ fontSize: 15.5, fontWeight: "700", color: C.ink }}>{t("Absent on", "अनुपस्थित")} {label}</Text>
      <Text style={{ fontSize: 14, color: note ? C.ink : C.muted, marginTop: 3 }}>
        {note ? (fromParent ? `✉ ${note.replace(/^Parent:\s*/, "")}` : note) : t("No reason given yet. Tell the class teacher why.", "अभी कोई कारण नहीं दिया। कक्षा अध्यापक को कारण बताएँ।")}
      </Text>
      {fromParent && <Text style={{ fontSize: 12, color: C.teal, fontWeight: "700", marginTop: 4 }}>✓ {t("Your reason was sent", "आपका कारण भेजा गया")}</Text>}
      {!fromParent && (open ? (
        <View style={{ marginTop: 10, gap: 8 }}>
          <TextInput value={text} onChangeText={setText} maxLength={180} placeholder={t("Reason, e.g. fever", "कारण, जैसे बुखार")} placeholderTextColor="#9aa4b2" style={st.input} editable={!busy} autoFocus />
          {error ? <Text style={{ color: C.red, fontWeight: "600" }}>⚠ {error}</Text> : null}
          <View style={{ flexDirection: "row", gap: 8 }}>
            <Button title={t("Cancel", "रद्द करें")} tone="ghost" onPress={() => { setOpen(false); setError(null); }} disabled={busy} style={{ flex: 1, minHeight: 46 }} />
            <Button title={t("Send to teacher", "शिक्षक को भेजें")} onPress={() => void send()} busy={busy} style={{ flex: 1.4, minHeight: 46 }} />
          </View>
        </View>
      ) : (
        <Button title={t("Send a reason", "कारण भेजें")} tone="ghost" onPress={() => setOpen(true)} style={{ marginTop: 10, minHeight: 44 }} />
      ))}
    </Card>
  );
}

const st = StyleSheet.create({
  tile: { flex: 1, backgroundColor: C.white, borderRadius: R.lg, borderWidth: 1, borderColor: C.line, padding: 12, gap: 6 },
  tileIcon: { width: 32, height: 32, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  tileValue: { fontSize: 22, fontWeight: "800" },
  tileLabel: { fontSize: 12, color: C.muted, fontWeight: "600" },
  monthBar: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 12 },
  navBtn: { width: 40, height: 40, borderRadius: 10, borderWidth: 1, borderColor: C.line, alignItems: "center", justifyContent: "center" },
  monthTitle: { fontSize: 17, fontWeight: "700", color: C.ink },
  grid: { flexDirection: "row", flexWrap: "wrap" },
  head: { width: `${100 / 7}%`, textAlign: "center", fontSize: 12, fontWeight: "800", color: C.muted, paddingBottom: 6 },
  cellBox: { width: `${100 / 7}%`, padding: 2.5 },
  cell: { height: 44, borderRadius: 8, borderWidth: 1, borderColor: "#e8eef5", alignItems: "center", justifyContent: "center" },
  dayNum: { fontSize: 13, fontWeight: "600" },
  legend: { flexDirection: "row", flexWrap: "wrap", gap: 14, marginTop: 12, paddingTop: 10, borderTopWidth: 1, borderTopColor: C.line },
  swatch: { width: 12, height: 12, borderRadius: 3, borderWidth: 1 },
  section: { fontSize: 17, fontWeight: "700", color: C.ink, marginTop: 4 },
  input: { borderWidth: 1, borderColor: C.edge, borderRadius: R.md, paddingHorizontal: 14, minHeight: 48, fontSize: 15.5, color: C.ink, backgroundColor: C.white },
});
