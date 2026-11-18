import Ionicons from "@expo/vector-icons/Ionicons";
import { router } from "expo-router";
import { goBack } from "@/nav";
import { StatusBar } from "expo-status-bar";
import { useState } from "react";
import { ScrollView, View } from "react-native";
import { Pressable } from "@/components/Tap";
import { Text } from "@/components/Text";
import { SafeAreaView } from "react-native-safe-area-context";
import { api, ApiError } from "@/api/client";
import { homeHref, useAuth } from "@/auth/AuthProvider";
import { useDialog } from "@/components/Dialog";
import { LanguageMenu } from "@/components/LanguageMenu";
import { Button, Card, ErrorBox, PasswordField, PasswordStrength } from "@/components/ui";
import { passwordChecks } from "@/format";
import { useLang } from "@/i18n";
import { C } from "@/theme";

/**
 * Choose a new password. After signing in with a temporary password from the school this is required (like the
 * website); from My Profile it is optional and has a Back button.
 */
export default function ChangePassword() {
  const { refresh, signOut, me } = useAuth();
  const { t } = useLang();
  const confirm = useDialog();
  const forced = !!me?.must_reset_password;
  const [f, setF] = useState({ current: "", next: "", confirm: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const rules = passwordChecks(f.next, t);
  const save = async () => {
    if (!f.current) return setError(forced ? t("Enter the temporary password.", "अस्थायी पासवर्ड डालें।") : t("Enter your current password.", "मौजूदा पासवर्ड डालें।"));
    if (!rules.every((r) => r.ok)) return setError(t(`The new password is not strong enough. Add: ${rules.find((r) => !r.ok)?.label ?? ""}`, `नया पासवर्ड पर्याप्त मज़बूत नहीं है। जोड़ें: ${rules.find((r) => !r.ok)?.label ?? ""}`));
    if (f.next === f.current) return setError(t("The new password must be different from the current one.", "नया पासवर्ड मौजूदा पासवर्ड से अलग होना चाहिए।"));
    if (f.next !== f.confirm) return setError(t("The two new passwords do not match.", "दोनों नए पासवर्ड एक जैसे नहीं हैं।"));
    setBusy(true);
    setError(null);
    try {
      await api("/me/password", { body: { current_password: f.current, password: f.next, password_confirmation: f.confirm } });
      await refresh();
      await confirm({ alert: true, title: t("Password changed", "पासवर्ड बदल गया"), message: t("Use the new password next time you sign in.", "अगली बार साइन इन में नया पासवर्ड इस्तेमाल करें।"), icon: "checkmark-circle-outline", confirmText: t("OK", "ठीक है") });
      router.replace(homeHref(me));
    } catch (e) {
      setError(e instanceof ApiError && e.code === "WRONG_PASSWORD" ? t("The current password is wrong.", "मौजूदा पासवर्ड गलत है।") : e instanceof ApiError ? e.message : t("Something went wrong.", "कुछ गड़बड़ हुई।"));
      setBusy(false);
    }
  };

  const logout = async () => {
    const ok = await confirm({ title: t("Log out?", "लॉग आउट करें?"), confirmText: t("Log out", "लॉग आउट"), tone: "danger", icon: "log-out-outline" });
    if (!ok) return;
    await signOut(); // the root layout then opens the landing page
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.ground }}>
      <StatusBar style="dark" />
      <ScrollView contentContainerStyle={{ padding: 20 }} keyboardShouldPersistTaps="handled">
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
          {!forced ? (
            <Pressable onPress={() => goBack(homeHref(me))} hitSlop={12} style={{ flexDirection: "row", alignItems: "center", minHeight: 44 }} accessibilityLabel={t("Back", "वापस")}>
              <Ionicons name="chevron-back" size={22} color={C.primary} />
              <Text style={{ color: C.primary, fontWeight: "700", fontSize: 15 }}>{t("Back", "वापस")}</Text>
            </Pressable>
          ) : <View />}
          <LanguageMenu dark />
        </View>
        <Text style={{ fontSize: 26, fontWeight: "800", color: C.ink }}>{t("Set a new password", "नया पासवर्ड बनाएँ")}</Text>
        <Text style={{ color: C.muted, fontSize: 15, marginTop: 4, marginBottom: 18 }}>
          {forced
            ? t("You signed in with a temporary password. Choose your own to continue.", "आपने अस्थायी पासवर्ड से साइन इन किया है। आगे बढ़ने के लिए अपना पासवर्ड बनाएँ।")
            : t("Enter your current password, then the new one.", "मौजूदा पासवर्ड डालें, फिर नया पासवर्ड।")}
        </Text>
        <Card>
          <PasswordField label={forced ? t("Temporary password", "अस्थायी पासवर्ड") : t("Current password", "मौजूदा पासवर्ड")} value={f.current} maxLength={100} onChangeText={(v) => { setF({ ...f, current: v }); setError(null); }} />
          {/* A new password can never hold a space: it is not even typed in. */}
          <PasswordField label={t("New password", "नया पासवर्ड")} value={f.next} maxLength={64} onChangeText={(v) => { setF({ ...f, next: v.replace(/\s/g, "") }); setError(null); }} />
          <PasswordStrength value={f.next} rules={rules} t={t} />
          <PasswordField
            label={t("Type the new password again", "नया पासवर्ड दोबारा लिखें")}
            value={f.confirm}
            maxLength={64}
            onChangeText={(v) => { setF({ ...f, confirm: v.replace(/\s/g, "") }); setError(null); }}
            error={f.confirm && f.confirm !== f.next ? t("Does not match the new password", "नए पासवर्ड से मेल नहीं खाता") : null}
          />
          {error && <ErrorBox message={error} />}
          <Button title={t("Save password", "पासवर्ड सेव करें")} onPress={save} busy={busy} />
          {forced && <Button title={t("Log out", "लॉग आउट")} tone="ghost" onPress={() => void logout()} style={{ marginTop: 10 }} />}
        </Card>
      </ScrollView>
    </SafeAreaView>
  );
}
