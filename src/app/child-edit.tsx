import { useQueryClient } from "@tanstack/react-query";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView } from "react-native";
import { api, ApiError } from "@/api/client";
import { useAuth } from "@/auth/AuthProvider";
import { Text } from "@/components/Text";
import { Button, Card, Empty, ErrorBox, Field } from "@/components/ui";
import { cleanName } from "@/format";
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
  const [nameError, setNameError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!kid) return <Empty text={t("This child was not found.", "यह बच्चा नहीं मिला।")} />;

  const save = async () => {
    if (!f.first_name.trim()) return setNameError(t("First name is required", "पहला नाम आवश्यक है"));
    setNameError(null);
    setBusy(true);
    setError(null);
    try {
      await api(`/parent/children/${kid.id}`, { method: "PUT", body: { first_name: f.first_name.trim(), last_name: f.last_name.trim() || null, full_name_hi: f.full_name_hi.trim() || null } });
      // Names show on every page: the login (children list), the dashboard, fees and queries.
      await Promise.all([refresh(), qc.invalidateQueries()]);
      router.back();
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
          <Field label={`${t("First name", "पहला नाम")} *`} value={f.first_name} onChangeText={(v) => setF((s) => ({ ...s, first_name: cleanName(v) }))} error={nameError} maxLength={100} editable={!busy} />
          <Field label={t("Last name", "उपनाम")} value={f.last_name} onChangeText={(v) => setF((s) => ({ ...s, last_name: cleanName(v) }))} maxLength={100} editable={!busy} />
          <Field label={t("Full name in Hindi", "हिंदी में पूरा नाम")} value={f.full_name_hi} onChangeText={(v) => setF((s) => ({ ...s, full_name_hi: v }))} maxLength={150} placeholder="हिंदी में नाम" editable={!busy} />
          {error && <ErrorBox message={error} />}
          <Button title={t("Save changes", "बदलाव सेव करें")} onPress={() => void save()} busy={busy} />
          <Button title={t("Cancel", "रद्द करें")} tone="ghost" onPress={() => router.back()} disabled={busy} style={{ marginTop: 10 }} />
        </Card>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
