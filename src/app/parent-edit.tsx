import { useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView } from "react-native";
import { api, ApiError } from "@/api/client";
import { useAuth } from "@/auth/AuthProvider";
import { Text } from "@/components/Text";
import { Button, Card, ErrorBox, Field, Loading } from "@/components/ui";
import { cleanName, cleanPhone, isEmail } from "@/format";
import { useLang } from "@/i18n";
import { C } from "@/theme";

/** The parent corrects their own details. The mobile number is their login, so only the school can change it. */
export default function ParentEdit() {
  const { me, refresh } = useAuth();
  const { t } = useLang();
  const qc = useQueryClient();
  const p = me?.profile;
  const [f, setF] = useState({
    full_name: p?.name ?? "",
    full_name_hi: p?.full_name_hi ?? "",
    whatsapp: p?.whatsapp ?? "",
    email: p?.email ?? "",
    occupation: p?.occupation ?? "",
    address: p?.address ?? "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const set = (k: keyof typeof f) => (v: string) => setF((s) => ({ ...s, [k]: v }));

  if (!p) return <Loading />;

  const save = async () => {
    const e: Record<string, string> = {};
    if (!f.full_name.trim()) e.full_name = t("Name is required", "नाम आवश्यक है");
    if (f.whatsapp && !/^[6-9]\d{9}$/.test(f.whatsapp)) e.whatsapp = t("Enter a valid 10-digit mobile number", "मान्य 10 अंकों का मोबाइल नंबर डालें");
    if (f.email.trim() && !isEmail(f.email.trim())) e.email = t("Enter a valid email", "सही ईमेल डालें");
    setErrors(e);
    if (Object.keys(e).length) return;
    setBusy(true);
    setError(null);
    try {
      await api("/parent/me", {
        method: "PUT",
        body: {
          full_name: f.full_name.trim(),
          full_name_hi: f.full_name_hi.trim() || null,
          whatsapp: f.whatsapp || null,
          email: f.email.trim() || null,
          occupation: f.occupation.trim() || null,
          address: f.address.trim() || null,
        },
      });
      await Promise.all([refresh(), qc.invalidateQueries({ queryKey: ["/parent/guardians"] })]);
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
          <Text style={{ color: C.muted, fontSize: 13.5, marginBottom: 14 }}>{t("Your mobile number is your login; only the school can change it.", "मोबाइल नंबर आपका लॉगिन है, उसे केवल स्कूल बदल सकता है।")}</Text>
          <Field label={`${t("Full name", "पूरा नाम")} *`} value={f.full_name} onChangeText={(v) => set("full_name")(cleanName(v))} error={errors.full_name} maxLength={150} editable={!busy} />
          <Field label={t("Name (Hindi)", "नाम (हिंदी)")} value={f.full_name_hi} onChangeText={set("full_name_hi")} maxLength={150} placeholder="हिंदी में नाम" editable={!busy} />
          <Field label={t("Mobile (login)", "मोबाइल (लॉगिन)")} value={p.phone ?? me?.phone ?? ""} editable={false} />
          <Field label="WhatsApp" value={f.whatsapp} onChangeText={(v) => set("whatsapp")(cleanPhone(v))} error={errors.whatsapp} keyboardType="phone-pad" placeholder={t("If different from mobile", "अगर मोबाइल से अलग हो")} editable={!busy} />
          <Field label={t("Email", "ईमेल")} value={f.email} onChangeText={(v) => set("email")(v.replace(/\s+/g, "").toLowerCase())} error={errors.email} keyboardType="email-address" autoCapitalize="none" maxLength={150} editable={!busy} />
          <Field label={t("Occupation", "व्यवसाय")} value={f.occupation} onChangeText={set("occupation")} maxLength={100} editable={!busy} />
          <Field label={t("Address", "पता")} value={f.address} onChangeText={set("address")} multiline numberOfLines={3} textAlignVertical="top" style={{ minHeight: 90, paddingTop: 12 }} maxLength={300}
            placeholder={t("House no., street, city, pin code", "मकान सं., गली, शहर, पिन कोड")} editable={!busy} />
          {error && <ErrorBox message={error} />}
          <Button title={t("Save changes", "बदलाव सेव करें")} onPress={() => void save()} busy={busy} />
          <Button title={t("Cancel", "रद्द करें")} tone="ghost" onPress={() => router.back()} disabled={busy} style={{ marginTop: 10 }} />
        </Card>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
