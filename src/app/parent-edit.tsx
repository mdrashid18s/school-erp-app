import { useQueryClient } from "@tanstack/react-query";
import { goBack } from "@/nav";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView } from "react-native";
import { api, ApiError } from "@/api/client";
import { useAuth } from "@/auth/AuthProvider";
import { Text } from "@/components/Text";
import { Button, Card, ErrorBox, Field, Loading } from "@/components/ui";
import { addressError, cleanAddress, cleanEmail, cleanHindiName, cleanName, cleanOccupation, cleanPhone, emailError, hindiNameError, mobileError, nameError, occupationError } from "@/format";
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
  // Every change clears that field's error; `clean` keeps wrong characters out while typing.
  const set = (k: keyof typeof f, clean: (v: string) => string) => (v: string) => {
    setF((s) => ({ ...s, [k]: clean(v) }));
    setErrors((e) => ({ ...e, [k]: "" }));
  };

  if (!p) return <Loading />;

  const save = async () => {
    const all: Record<string, string | null> = {
      full_name: nameError(f.full_name, t, { max: 150 }),
      full_name_hi: hindiNameError(f.full_name_hi, t),
      whatsapp: mobileError(f.whatsapp, t),
      email: emailError(f.email, t),
      occupation: occupationError(f.occupation, t),
      address: addressError(f.address, t),
    };
    const e = Object.fromEntries(Object.entries(all).filter(([, v]) => v)) as Record<string, string>;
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
          <Text style={{ color: C.muted, fontSize: 13.5, marginBottom: 14 }}>{t("Your mobile number is your login; only the school can change it.", "मोबाइल नंबर आपका लॉगिन है, उसे केवल स्कूल बदल सकता है।")}</Text>
          <Field label={`${t("Full name", "पूरा नाम")} *`} value={f.full_name} onChangeText={set("full_name", cleanName)} error={errors.full_name} maxLength={150} autoCapitalize="words" autoCorrect={false} editable={!busy} />
          <Field label={t("Name (Hindi)", "नाम (हिंदी)")} value={f.full_name_hi} onChangeText={set("full_name_hi", cleanHindiName)} error={errors.full_name_hi} maxLength={150} placeholder="हिंदी में नाम" autoCorrect={false} editable={!busy} />
          <Field label={t("Mobile (login)", "मोबाइल (लॉगिन)")} value={p.phone ?? me?.phone ?? ""} editable={false} />
          <Field label="WhatsApp" value={f.whatsapp} onChangeText={set("whatsapp", cleanPhone)} error={errors.whatsapp} keyboardType="number-pad" maxLength={10} placeholder={t("If different from mobile", "अगर मोबाइल से अलग हो")} editable={!busy} />
          <Field label={t("Email", "ईमेल")} value={f.email} onChangeText={set("email", cleanEmail)} error={errors.email} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} maxLength={150} placeholder="name@gmail.com" editable={!busy} />
          <Field label={t("Occupation", "व्यवसाय")} value={f.occupation} onChangeText={set("occupation", cleanOccupation)} error={errors.occupation} maxLength={100} editable={!busy} />
          <Field label={t("Address", "पता")} value={f.address} onChangeText={set("address", cleanAddress)} error={errors.address} multiline numberOfLines={3} textAlignVertical="top" style={{ minHeight: 90, paddingTop: 12 }} maxLength={300}
            placeholder={t("House no., street, city, pin code", "मकान सं., गली, शहर, पिन कोड")} editable={!busy} />
          {error && <ErrorBox message={error} />}
          <Button title={t("Save changes", "बदलाव सेव करें")} onPress={() => void save()} busy={busy} />
          <Button title={t("Cancel", "रद्द करें")} tone="ghost" onPress={() => goBack("/(parent)/profile")} disabled={busy} style={{ marginTop: 10 }} />
        </Card>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
