import { useQueryClient } from "@tanstack/react-query";
import { useLocalSearchParams } from "expo-router";
import { goBack } from "@/nav";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, View } from "react-native";
import { Pressable } from "@/components/Tap";
import { Text } from "@/components/Text";
import { api, ApiError } from "@/api/client";
import type { StudentProfile } from "@/api/types";
import { useAuth } from "@/auth/AuthProvider";
import { Button, Card, ErrorBox, Field, Loading } from "@/components/ui";
import { useApi } from "@/hooks/useApi";
import { useLang } from "@/i18n";
import { addressError, cleanAddress, cleanDate, cleanEmail, cleanHindiName, cleanName, cleanPhone, dobError, emailError, hindiNameError, mobileError, nameError } from "@/format";
import { C } from "@/theme";

const GENDERS = [["female", "Female", "महिला"], ["male", "Male", "पुरुष"], ["other", "Other", "अन्य"]] as const;
const BLOOD = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

/**
 * Edit one card of My Profile, like the website's pencil: "personal" (name, Hindi name, date of birth, gender, blood group)
 * or "contact" (mobile, email, home address). Only that card's fields are sent. Class, roll and parents stay with the school.
 */
export default function ProfileEdit() {
  const { card } = useLocalSearchParams<{ card?: string }>();
  const which = card === "contact" ? "contact" : "personal";
  const q = useApi<StudentProfile>("/student/profile");
  if (q.isLoading || !q.data) return <Loading />;
  return <Form p={q.data} which={which} />;
}

function Form({ p, which }: { p: StudentProfile; which: "personal" | "contact" }) {
  const qc = useQueryClient();
  const { refresh } = useAuth();
  const { t, hi } = useLang();
  const primary = p.guardians.find((g) => g.is_primary_contact) ?? p.guardians[0];
  const [f, setF] = useState({
    first_name: p.student.first_name ?? "",
    last_name: p.student.last_name ?? "",
    full_name_hi: p.student.full_name_hi ?? "",
    date_of_birth: p.student.date_of_birth?.slice(0, 10) ?? "",
    gender: p.student.gender ?? "",
    blood_group: p.student.blood_group ?? "",
    phone: p.user.phone ?? "",
    email: p.user.email ?? "",
    address: primary?.address ?? "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Every change clears that field's error; `clean` keeps wrong characters out while typing.
  const set = (k: keyof typeof f, clean: (v: string) => string = (v) => v) => (v: string) => {
    setF((s) => ({ ...s, [k]: clean(v) }));
    setErrors((e) => ({ ...e, [k]: "" }));
  };

  const save = async () => {
    const all: Record<string, string | null> =
      which === "personal"
        ? {
            first_name: nameError(f.first_name, t),
            last_name: nameError(f.last_name, t, { required: false, min: 1 }),
            full_name_hi: hindiNameError(f.full_name_hi, t, 200),
            date_of_birth: dobError(f.date_of_birth, t),
          }
        : { phone: mobileError(f.phone, t), email: emailError(f.email, t), address: addressError(f.address, t, 500) };
    const e = Object.fromEntries(Object.entries(all).filter(([, v]) => v)) as Record<string, string>;
    setErrors(e);
    if (Object.keys(e).length) return;

    const body =
      which === "personal"
        ? { first_name: f.first_name.trim(), last_name: f.last_name.trim() || null, full_name_hi: f.full_name_hi.trim() || null, date_of_birth: f.date_of_birth || undefined, gender: f.gender || undefined, blood_group: f.blood_group || null }
        : { phone: f.phone.trim() || null, email: f.email.trim() || null, address: f.address.trim() || null };
    setBusy(true);
    setError(null);
    try {
      await api("/student/profile", { method: "PUT", body });
      await Promise.all([qc.invalidateQueries({ queryKey: ["/student/profile"] }), qc.invalidateQueries({ queryKey: ["/student/home"] }), refresh()]);
      goBack("/(student)/profile");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t("Could not save.", "सेव नहीं हुआ।"));
      setBusy(false);
    }
  };

  const chips = (items: readonly (readonly [string, string])[], value: string, onPick: (v: string) => void) => (
    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 14 }}>
      {items.map(([v, label]) => {
        const on = value === v;
        return (
          <Pressable key={v} onPress={() => onPick(on ? "" : v)} accessibilityRole="radio" accessibilityState={{ selected: on }}
            style={{ borderWidth: 1, borderColor: on ? C.primary : C.edge, backgroundColor: on ? C.primaryXlight : C.white, borderRadius: 999, paddingHorizontal: 14, paddingVertical: 9 }}>
            <Text style={{ color: on ? C.primaryDark : C.ink, fontWeight: "700" }}>{label}</Text>
          </Pressable>
        );
      })}
    </View>
  );

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: C.ground }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 32 }} keyboardShouldPersistTaps="handled">
        <Card>
          <Text style={{ fontSize: 18, fontWeight: "800", color: C.ink, marginBottom: 14 }}>{which === "personal" ? t("Personal details", "व्यक्तिगत जानकारी") : t("Contact & address", "संपर्क और पता")}</Text>
          {which === "personal" ? (
            <>
              <Field label={`${t("First name", "पहला नाम")} *`} value={f.first_name} onChangeText={set("first_name", cleanName)} error={errors.first_name} maxLength={100} autoCapitalize="words" autoCorrect={false} />
              <Field label={t("Last name", "उपनाम")} value={f.last_name} onChangeText={set("last_name", cleanName)} error={errors.last_name} maxLength={100} autoCapitalize="words" autoCorrect={false} />
              <Field label={t("Name in Hindi", "हिंदी में नाम")} value={f.full_name_hi} onChangeText={set("full_name_hi", cleanHindiName)} error={errors.full_name_hi} maxLength={200} placeholder="हिंदी में नाम" autoCorrect={false} />
              <Field label={t("Date of birth (YYYY-MM-DD)", "जन्म तिथि (YYYY-MM-DD)")} value={f.date_of_birth} onChangeText={set("date_of_birth", cleanDate)} error={errors.date_of_birth} keyboardType="number-pad" maxLength={10} placeholder="2015-06-21" />
              <Text style={{ fontSize: 14, fontWeight: "700", color: C.ink, marginBottom: 8 }}>{t("Gender", "लिंग")}</Text>
              {chips(GENDERS.map((g) => [g[0], hi ? g[2] : g[1]] as const), f.gender, set("gender"))}
              <Text style={{ fontSize: 14, fontWeight: "700", color: C.ink, marginBottom: 8 }}>{t("Blood group", "ब्लड ग्रुप")}</Text>
              {chips(BLOOD.map((b) => [b, b] as const), f.blood_group, set("blood_group"))}
            </>
          ) : (
            <>
              <Field label={t("Mobile", "मोबाइल")} value={f.phone} onChangeText={set("phone", cleanPhone)} error={errors.phone} keyboardType="number-pad" maxLength={10} placeholder="98765 43210" />
              <Field label={t("Email", "ईमेल")} value={f.email} onChangeText={set("email", cleanEmail)} error={errors.email} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} maxLength={150} placeholder="name@gmail.com" />
              <Field label={t("Home address", "घर का पता")} value={f.address} onChangeText={set("address", cleanAddress)} error={errors.address} multiline numberOfLines={3} textAlignVertical="top" style={{ minHeight: 90, paddingTop: 12 }} maxLength={500}
                placeholder={t("House no., street, city, pin code", "मकान सं., गली, शहर, पिन कोड")} />
            </>
          )}
          {error && <ErrorBox message={error} />}
          <Button title={t("Save", "सेव करें")} onPress={save} busy={busy} />
          <Button title={t("Cancel", "रद्द करें")} tone="ghost" onPress={() => goBack("/(student)/profile")} disabled={busy} style={{ marginTop: 10 }} />
        </Card>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
