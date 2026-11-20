import Ionicons from "@expo/vector-icons/Ionicons";
import { Image } from "expo-image";
import { router } from "expo-router";
import { goBack } from "@/nav";
import { useEffect, useRef, useState } from "react";
import { ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from "react-native";
import { Pressable } from "@/components/Tap";
import { Text } from "@/components/Text";
import { SafeAreaView } from "react-native-safe-area-context";
import { ApiError, mediaUrl } from "@/api/client";
import type { School } from "@/api/types";
import { homeHref, normaliseCode, StaffLoginError, useAuth } from "@/auth/AuthProvider";
import { LanguageMenu } from "@/components/LanguageMenu";
import { BRAND_LOGO } from "@/components/Splash";
import { Button, ErrorBox, Field, PasswordField } from "@/components/ui";
import { cleanLoginId, loginIdError, loginPasswordError } from "@/format";
import { useLang } from "@/i18n";
import { C, R } from "@/theme";

type Check = { state: "idle" } | { state: "checking" } | { state: "ok"; school: School; code: string } | { state: "bad"; message: string };

/**
 * Sign in: 1) the school code is checked with the server as soon as it is typed (spinner while checking, then the
 * school's name with a green tick and its address); 2) login ID and password, enabled only for a verified school.
 */
export default function SignIn() {
  const { checkSchool, signIn, schoolCode } = useAuth();
  const { t } = useLang();
  const [code, setCode] = useState(schoolCode ?? "");
  const [check, setCheck] = useState<Check>({ state: "idle" });
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState<{ identifier?: string | null; password?: string | null }>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const seq = useRef(0);

  const verify = async (raw: string) => {
    const c = normaliseCode(raw);
    if (c.length < 3) return setCheck({ state: "idle" });
    const mine = ++seq.current;
    setCheck({ state: "checking" });
    try {
      const school = await checkSchool(c);
      if (mine === seq.current) setCheck({ state: "ok", school, code: c });
    } catch (e) {
      if (mine !== seq.current) return;
      const message =
        e instanceof ApiError && e.status === 404 ? t("No school has this code. Check it with your school office.", "इस कोड का कोई स्कूल नहीं है। स्कूल ऑफ़िस से कोड जाँचें।")
        : e instanceof ApiError && e.status === 423 ? t("This school's account is closed at the moment.", "इस स्कूल का खाता अभी बंद है।")
        : e instanceof ApiError ? e.message : t("Could not check the code.", "कोड जाँचा नहीं जा सका।");
      setCheck({ state: "bad", message });
    }
  };

  // Checks the code a moment after the person stops typing.
  useEffect(() => {
    const tm = setTimeout(() => verify(code), 600);
    return () => clearTimeout(tm);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [code]);

  const ready = check.state === "ok";
  const submit = async () => {
    if (!ready || busy) return;
    const fe = { identifier: loginIdError(identifier, t), password: loginPasswordError(password, t) };
    setFieldErrors(fe);
    if (fe.identifier || fe.password) return;
    setBusy(true);
    setError(null);
    try {
      const m = await signIn(check.code, identifier, password);
      router.replace(homeHref(m));
    } catch (e) {
      setError(
        e instanceof StaffLoginError ? t("This app is for students and parents. School staff, please use the school website.", "यह ऐप विद्यार्थियों और अभिभावकों के लिए है। स्कूल स्टाफ़ कृपया स्कूल की वेबसाइट इस्तेमाल करें।")
        : e instanceof ApiError && e.code === "INVALID_CREDENTIALS" ? t("Wrong login ID or password.", "लॉगिन आईडी या पासवर्ड गलत है।")
        : e instanceof ApiError && e.code === "LOGIN_BLOCKED" ? t("Logins are turned off for your account. Ask the school office.", "आपके खाते का लॉगिन बंद है। स्कूल ऑफ़िस से पूछें।")
        : e instanceof ApiError && e.code === "TOO_MANY_ATTEMPTS" ? t("Too many wrong tries. Wait 15 minutes and try again.", "बहुत बार गलत कोशिश हुई। 15 मिनट बाद फिर कोशिश करें।")
        : e instanceof ApiError ? e.message : t("Something went wrong. Try again.", "कुछ गड़बड़ हुई। फिर कोशिश करें।"),
      );
      setBusy(false);
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.primary }} edges={["top"]}>
      <KeyboardAvoidingView style={{ flex: 1, backgroundColor: C.ground }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView contentContainerStyle={{ paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
          {/* The website's login: a blue band, then the white card over it. */}
          <View style={s.band}>
            <View style={s.bubble} />
            <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
              <Pressable onPress={() => goBack("/")} hitSlop={12} style={s.back} accessibilityLabel={t("Back", "वापस")}>
                <Ionicons name="chevron-back" size={22} color={C.white} />
                <Text style={{ color: C.white, fontWeight: "600", fontSize: 15 }}>{t("Back", "वापस")}</Text>
              </Pressable>
              <LanguageMenu />
            </View>
            <Text style={s.h1}>{t("Welcome back", "फिर से स्वागत है")}</Text>
            <Text style={s.sub}>{t("Sign in to your school account", "अपने स्कूल खाते में साइन इन करें")}</Text>
          </View>
          <View style={{ paddingHorizontal: 20, marginTop: -36 }}>
            <View style={s.card}>
              {/* Step 1: school code */}
              <Field
                label={t("School code", "स्कूल कोड")}
                value={code}
                onChangeText={(v) => { setCode(v.replace(/[^a-zA-Z0-9]/g, "").toUpperCase()); setError(null); }}
                autoCapitalize="characters"
                autoCorrect={false}
                placeholder={t("e.g. STMARYS", "जैसे STMARYS")}
                maxLength={20}
                editable={!busy}
                returnKeyType="next"
                error={check.state === "bad" ? check.message : null}
                right={
                  <View style={{ paddingRight: 14 }}>
                    {check.state === "checking" && <ActivityIndicator color={C.primary} />}
                    {check.state === "ok" && <Ionicons name="checkmark-circle" size={24} color="#16a34a" />}
                    {check.state === "bad" && <Ionicons name="close-circle" size={24} color={C.red} />}
                  </View>
                }
              />
              {check.state === "checking" && <Text style={s.checking}>{t("Checking the school code…", "स्कूल कोड जाँचा जा रहा है…")}</Text>}
              {check.state === "ok" && (
                <View style={s.school}>
                  {check.school.logo_url ? (
                    <Image source={{ uri: mediaUrl(check.school.logo_url)!, headers: { "X-School-Code": check.code } }} style={s.schoolLogo} contentFit="contain" />
                  ) : (
                    <View style={[s.schoolLogo, { alignItems: "center", justifyContent: "center", backgroundColor: C.white }]}>
                      <Image source={BRAND_LOGO} style={{ width: 38, height: 38 }} contentFit="contain" />
                    </View>
                  )}
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                      <Text style={[s.schoolName, { flexShrink: 1 }]}>{check.school.name}</Text>
                      <Ionicons name="checkmark-circle" size={18} color="#16a34a" accessibilityLabel={t("Verified", "सत्यापित")} />
                    </View>
                    {check.school.address ? (
                      <View style={{ flexDirection: "row", alignItems: "flex-start", gap: 4, marginTop: 2 }}>
                        <Ionicons name="location-outline" size={14} color={C.muted} style={{ marginTop: 2 }} />
                        <Text style={s.address}>{check.school.address}</Text>
                      </View>
                    ) : null}
                  </View>
                </View>
              )}

              {/* Step 2: login ID and password (only for a verified school) */}
              <View style={{ opacity: ready ? 1 : 0.45 }} pointerEvents={ready ? "auto" : "none"}>
                <Field
                  label={t("Login ID", "लॉगिन आईडी")}
                  value={identifier}
                  onChangeText={(v) => { setIdentifier(cleanLoginId(v)); setFieldErrors((e) => ({ ...e, identifier: null })); setError(null); }}
                  placeholder={t("Admission no., mobile number or email", "प्रवेश संख्या, मोबाइल नंबर या ईमेल")}
                  autoCapitalize="none"
                  autoCorrect={false}
                  maxLength={150}
                  editable={ready && !busy}
                  textContentType="username"
                  error={fieldErrors.identifier}
                />
                <PasswordField
                  label={t("Password", "पासवर्ड")}
                  value={password}
                  onChangeText={(v) => { setPassword(v); setFieldErrors((e) => ({ ...e, password: null })); setError(null); }}
                  maxLength={100}
                  editable={ready && !busy}
                  textContentType="password"
                  onSubmitEditing={submit}
                  error={fieldErrors.password}
                />
              </View>

              {error && <ErrorBox message={error} />}

              <Button title={busy ? t("Signing in…", "साइन इन हो रहा है…") : t("Sign in", "साइन इन करें")} onPress={submit} busy={busy} disabled={!ready} style={{ marginTop: 6 }} />
            </View>

            <Text style={s.help}>{t("Forgot your password? Ask your school office to reset it.", "पासवर्ड भूल गए? स्कूल ऑफ़िस से रीसेट करवाएँ।")}</Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  band: { backgroundColor: C.primary, paddingHorizontal: 20, paddingTop: 8, paddingBottom: 56, overflow: "hidden" },
  bubble: { position: "absolute", right: -60, top: -60, width: 200, height: 200, borderRadius: 100, backgroundColor: "rgba(255,255,255,0.10)" },
  back: { flexDirection: "row", alignItems: "center", alignSelf: "flex-start", minHeight: 44 },
  h1: { fontSize: 28, fontWeight: "700", color: C.white },
  sub: { fontSize: 16, color: "#d8e9f7", marginTop: 2 },
  card: { backgroundColor: C.white, borderRadius: 24, borderWidth: 1, borderColor: C.line, padding: 20, shadowColor: "#0b2540", shadowOpacity: 0.12, shadowRadius: 18, shadowOffset: { width: 0, height: 8 }, elevation: 6 },
  checking: { color: C.primary, fontSize: 13, fontWeight: "600", marginTop: -6, marginBottom: 12 },
  school: { flexDirection: "row", alignItems: "center", gap: 12, backgroundColor: "#ecfdf3", borderRadius: R.md, borderWidth: 1, borderColor: "#bbf7d0", padding: 12, marginTop: -4, marginBottom: 16 },
  schoolLogo: { width: 44, height: 44, borderRadius: 10, backgroundColor: C.white },
  schoolName: { fontSize: 16, fontWeight: "800", color: C.ink },
  address: { flex: 1, fontSize: 13, color: C.muted, lineHeight: 18 },
  help: { textAlign: "center", color: C.muted, fontSize: 13, marginTop: 18 },
});
