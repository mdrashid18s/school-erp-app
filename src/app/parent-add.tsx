import { useQueryClient } from "@tanstack/react-query";
import { goBack } from "@/nav";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, Switch, View } from "react-native";
import { Pressable } from "@/components/Tap";
import { api, ApiError } from "@/api/client";
import { useAuth } from "@/auth/AuthProvider";
import { Text } from "@/components/Text";
import { Button, Card, ErrorBox, Field } from "@/components/ui";
import { cleanName, cleanPhone, mobileError, nameError, RELATIONS } from "@/format";
import { useLang } from "@/i18n";
import { C } from "@/theme";

/** Add the other parent (e.g. the mother) to all of this parent's children, optionally as the primary contact. */
export default function ParentAdd() {
  const { me } = useAuth();
  const { t, hi } = useLang();
  const qc = useQueryClient();
  const [f, setF] = useState({ full_name: "", phone: "", relation: me?.children?.[0]?.relation === "mother" ? "father" : "mother", primary: false });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const save = async () => {
    const e: Record<string, string> = {};
    const nameErr = nameError(f.full_name, t, { max: 150 });
    if (nameErr) e.full_name = nameErr;
    const phoneErr = mobileError(f.phone, t, true);
    if (phoneErr) e.phone = phoneErr;
    else if (f.phone === (me?.profile?.phone ?? me?.phone)) e.phone = t("This is your own number. Enter the other parent's mobile number.", "यह आपका अपना नंबर है। दूसरे अभिभावक का मोबाइल नंबर डालें।");
    setErrors(e);
    if (Object.keys(e).length) return;
    setBusy(true);
    setError(null);
    try {
      await api("/parent/guardians", { body: { full_name: f.full_name.trim(), phone: f.phone, relation: f.relation, is_primary_contact: f.primary } });
      await qc.invalidateQueries({ queryKey: ["/parent/guardians"] });
      goBack("/(parent)/profile");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t("Could not add.", "जोड़ा नहीं जा सका।"));
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: C.ground }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 32 }} keyboardShouldPersistTaps="handled">
        <Card>
          <Text style={{ color: C.muted, fontSize: 13.5, marginBottom: 14 }}>{t("The other parent is added to all your children.", "दूसरे माता/पिता को आपके सभी बच्चों से जोड़ा जाएगा।")}</Text>
          <Field label={`${t("Full name", "पूरा नाम")} *`} value={f.full_name} onChangeText={(v) => { setF((s) => ({ ...s, full_name: cleanName(v) })); setErrors((x) => ({ ...x, full_name: "" })); }} error={errors.full_name} maxLength={150} autoCapitalize="words" autoCorrect={false} editable={!busy} />
          <Field label={`${t("Mobile", "मोबाइल")} *`} value={f.phone} onChangeText={(v) => { setF((s) => ({ ...s, phone: cleanPhone(v) })); setErrors((x) => ({ ...x, phone: "" })); }} error={errors.phone} keyboardType="number-pad" maxLength={10} placeholder="98765 43210" editable={!busy} />

          <Text style={{ fontSize: 14, fontWeight: "700", color: C.ink, marginBottom: 8 }}>{t("Relation", "संबंध")} *</Text>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 16 }}>
            {Object.entries(RELATIONS).map(([k, words]) => {
              const on = f.relation === k;
              return (
                <Pressable key={k} onPress={() => setF((s) => ({ ...s, relation: k }))} disabled={busy} accessibilityRole="radio" accessibilityState={{ selected: on }}
                  style={{ borderWidth: 1, borderColor: on ? C.primary : C.edge, backgroundColor: on ? C.primaryXlight : C.white, borderRadius: 999, paddingHorizontal: 14, paddingVertical: 9 }}>
                  <Text style={{ color: on ? C.primaryDark : C.ink, fontWeight: "700" }}>{words[hi ? 1 : 0]}</Text>
                </Pressable>
              );
            })}
          </View>

          <Pressable onPress={() => setF((s) => ({ ...s, primary: !s.primary }))} disabled={busy} style={{ flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 16 }} accessibilityRole="switch" accessibilityState={{ checked: f.primary }}>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 15, fontWeight: "700", color: C.ink }}>{t("Set as primary contact", "मुख्य संपर्क बनाएँ")}</Text>
              <Text style={{ fontSize: 13, color: C.muted }}>{t("The school will reach this parent first.", "स्कूल सबसे पहले इन्हीं से संपर्क करेगा।")}</Text>
            </View>
            <Switch value={f.primary} onValueChange={(v) => setF((s) => ({ ...s, primary: v }))} trackColor={{ true: C.primaryLight, false: C.edge }} thumbColor={f.primary ? C.primary : C.white} disabled={busy} />
          </Pressable>

          {error && <ErrorBox message={error} />}
          <Button title={t("Add parent", "अभिभावक जोड़ें")} onPress={() => void save()} busy={busy} />
          <Button title={t("Cancel", "रद्द करें")} tone="ghost" onPress={() => goBack("/(parent)/profile")} disabled={busy} style={{ marginTop: 10 }} />
        </Card>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
