import { ActivityIndicator, Pressable, StyleSheet, View, type StyleProp, type TextInputProps, type ViewStyle } from "react-native";
import { Text, TextInput } from "./Text";
import { C, card, R } from "../theme";
import { dateLocale, useLang } from "../i18n";

/** The main button. While `busy` it shows a spinner and cannot be pressed again. */
export function Button({ title, onPress, busy, disabled, tone = "primary", style }: {
  title: string;
  onPress: () => void;
  busy?: boolean;
  disabled?: boolean;
  tone?: "primary" | "ghost" | "light";
  style?: ViewStyle;
}) {
  const off = disabled || busy;
  const bg = tone === "primary" ? C.primary : tone === "light" ? C.white : "transparent";
  const fg = tone === "primary" ? C.white : C.primary;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!off, busy: !!busy }}
      disabled={off}
      onPress={onPress}
      style={({ pressed }) => [
        s.btn,
        { backgroundColor: bg, opacity: off && !busy ? 0.55 : pressed ? 0.85 : 1 },
        tone === "ghost" && { borderWidth: 1, borderColor: C.edge },
        style,
      ]}
    >
      {busy && <ActivityIndicator color={fg} style={{ marginRight: 8 }} />}
      <Text style={[s.btnText, { color: fg }]}>{title}</Text>
    </Pressable>
  );
}

export function Field({ label, error, right, ...props }: TextInputProps & { label: string; error?: string | null; right?: React.ReactNode }) {
  return (
    <View style={{ marginBottom: 14 }}>
      <Text style={s.label}>{label}</Text>
      <View style={[s.inputWrap, error ? { borderColor: C.red } : null, props.editable === false ? { backgroundColor: C.wash } : null]}>
        <TextInput placeholderTextColor="#9aa4b2" {...props} style={[s.input, props.style]} />
        {right}
      </View>
      {error ? <Text style={s.fieldError}>{error}</Text> : null}
    </View>
  );
}

export function Card({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[card, style]}>{children}</View>;
}

export function Pill({ text, tone = "plain" }: { text: string; tone?: "ok" | "bad" | "info" | "plain" | "due" }) {
  const t = { ok: [C.tealBg, C.teal], bad: [C.redBg, C.red], info: [C.primaryXlight, C.primaryDark], plain: [C.wash, C.muted], due: [C.sand, C.sandInk] }[tone];
  return (
    <View style={{ backgroundColor: t[0], borderRadius: 999, paddingHorizontal: 9, paddingVertical: 3, alignSelf: "flex-start" }}>
      <Text style={{ color: t[1], fontSize: 12, fontWeight: "700" }}>{text}</Text>
    </View>
  );
}

export function Loading() {
  return (
    <View style={{ flex: 1, alignItems: "center", justifyContent: "center", padding: 40 }}>
      <ActivityIndicator size="large" color={C.primary} />
    </View>
  );
}

export function ErrorBox({ message, onRetry }: { message: string; onRetry?: () => void }) {
  const { t } = useLang();
  return (
    <View style={s.errorBox}>
      <Text style={{ color: C.red, fontWeight: "600" }}>⚠ {message}</Text>
      {onRetry && <Text onPress={onRetry} style={{ color: C.primary, fontWeight: "700", marginTop: 6 }}>{t("Try again", "फिर कोशिश करें")}</Text>}
    </View>
  );
}

export function Empty({ text }: { text: string }) {
  return <Text style={{ color: C.muted, textAlign: "center", paddingVertical: 24 }}>{text}</Text>;
}

export function Initials({ name, size = 44 }: { name: string; size?: number }) {
  const ini = name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]?.toUpperCase()).join("") || "?";
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: C.tealBg, alignItems: "center", justifyContent: "center" }}>
      <Text style={{ color: C.teal, fontWeight: "800", fontSize: size * 0.36 }}>{ini}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  btn: { minHeight: 52, borderRadius: R.md, flexDirection: "row", alignItems: "center", justifyContent: "center", paddingHorizontal: 18 },
  btnText: { fontSize: 16, fontWeight: "700" },
  label: { fontSize: 14, fontWeight: "700", color: C.ink, marginBottom: 6 },
  inputWrap: { flexDirection: "row", alignItems: "center", borderWidth: 1, borderColor: C.edge, borderRadius: R.md, backgroundColor: C.white, minHeight: 52 },
  input: { flex: 1, paddingHorizontal: 14, fontSize: 16, color: C.ink, minHeight: 50 },
  fieldError: { color: C.red, fontSize: 13, marginTop: 5, fontWeight: "600" },
  errorBox: { backgroundColor: C.redBg, borderRadius: R.md, padding: 12, borderWidth: 1, borderColor: "#f3c9c6", marginVertical: 8 },
});

/** "2026-10-30" → "30 Oct 2026" (or in Hindi). */
export const fmtDate = (d: string | null | undefined, hi = false) =>
  d ? new Date(d.slice(0, 10) + "T00:00:00").toLocaleDateString(dateLocale(hi), { day: "2-digit", month: "short", year: "numeric" }) : "–";

/** "13:00" → "1:00" */
export const clock = (hhmm: string) => {
  const [h, m] = hhmm.split(":").map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, "0")}`;
};
