import { useQueryClient } from "@tanstack/react-query";
import { useLocalSearchParams } from "expo-router";
import { goBack } from "@/nav";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView } from "react-native";
import { api, ApiError } from "@/api/client";
import { useAuth } from "@/auth/AuthProvider";
import { Text } from "@/components/Text";
import { Button, Card, Empty, ErrorBox, Field } from "@/components/ui";
import { cleanHindiName, cleanName, hindiNameError, nameError } from "@/format";
import { useLang } from "@/i18n";
import { useChild } from "@/parent/ChildProvider";
import { C } from "@/theme";

/** The parent corrects their child's name (English and Hindi). Class, roll no. and admission no. stay with the school. */
export default function ChildEdit() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { refresh } = useAuth();
  const { kids } = useChild();
  const { t } = useLang();
  const qc = useQueryClient();
  const kid = kids.find((k) => k.id === id);
  const [f, setF] = useState({ first_name: kid?.first_name ?? "", last_name: kid?.last_name ?? "", full_name_hi: kid?.full_name_hi ?? "" });
  const [errors, setErrors] = useState<Record<string, string | null>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const set = (k: keyof typeof f, clean: (v: string) => string) => (v: string) => {
    setF((s) => ({ ...s, [k]: clean(v) }));
    setErrors((e) => ({ ...e, [k]: null }));
  };

  if (!kid) return <Empty text={t("This child was not found.", "यह बच्चा नहीं मिला।")} />;

  const save = async () => {
    const e = {
      first_name: nameError(f.first_name, t),
      last_name: nameError(f.last_name, t, { required: false, min: 1 }),
      full_name_hi: hindiNameError(f.full_name_hi, t),
    };
    setErrors(e);
    if (Object.values(e).some(Boolean)) return;
    setBusy(true);
    setError(null);
    try {
      await api(`/parent/children/${kid.id}`, { method: "PUT", body: { first_name: f.first_name.trim(), last_name: f.last_name.trim() || null, full_name_hi: f.full_name_hi.trim() || null } });
      // Names show on every page: the login (children list), the dashboard, fees and queries.
      await Promise.all([refresh(), qc.invalidateQueries()]);
      goBack("/(parent)/profile");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t("Could not save.", "सेव नहीं हुआ।"));
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: C.ground }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 32 }} keyboardShouldPersistTaps="handled">
        <Card>
          <Text style={{ color: C.muted, fontSize: 13.5, marginBottom: 14 }}>
            {t("Correct the spelling of your child's name. Class, roll no. and admission no. are kept by the school.", "बच्चे के नाम की वर्तनी ठीक करें। कक्षा, रोल नं. और प्रवेश सं. स्कूल रखता है।")}
          </Text>
          <Field label={`${t("First name", "पहला नाम")} *`} value={f.first_name} onChangeText={set("first_name", cleanName)} error={errors.first_name} maxLength={100} autoCapitalize="words" autoCorrect={false} editable={!busy} />
          <Field label={t("Last name", "उपनाम")} value={f.last_name} onChangeText={set("last_name", cleanName)} error={errors.last_name} maxLength={100} autoCapitalize="words" autoCorrect={false} editable={!busy} />
          <Field label={t("Full name in Hindi", "हिंदी में पूरा नाम")} value={f.full_name_hi} onChangeText={set("full_name_hi", cleanHindiName)} error={errors.full_name_hi} maxLength={150} placeholder="हिंदी में नाम" autoCorrect={false} editable={!busy} />
          {error && <ErrorBox message={error} />}
          <Button title={t("Save changes", "बदलाव सेव करें")} onPress={() => void save()} busy={busy} />
          <Button title={t("Cancel", "रद्द करें")} tone="ghost" onPress={() => goBack("/(parent)/profile")} disabled={busy} style={{ marginTop: 10 }} />
        </Card>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
