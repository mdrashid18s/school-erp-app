import { Hind_300Light, Hind_400Regular, Hind_500Medium, Hind_600SemiBold, Hind_700Bold, useFonts } from "@expo-google-fonts/hind";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { router, Stack, useGlobalSearchParams, usePathname } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect, useState } from "react";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { AuthProvider, useAuth } from "@/auth/AuthProvider";
import { DialogProvider } from "@/components/Dialog";
import { LanguageMenu } from "@/components/LanguageMenu";
import { usePushSetup } from "@/hooks/usePushSetup";
import { LangProvider, useLang } from "@/i18n";
import { ChildProvider, useChild } from "@/parent/ChildProvider";
import { setActivityTracking, trackScreen } from "@/activity";
import { C } from "@/theme";

void SplashScreen.preventAutoHideAsync();

/** Inner pages (a result, a question, Announcements): the website's blue top bar with a white title and back arrow. */
const header = {
  headerShown: true,
  headerStyle: { backgroundColor: C.primary },
  headerTintColor: C.white,
  headerTitleStyle: { color: C.white, fontFamily: "Hind_600SemiBold", fontSize: 18 },
  headerShadowVisible: false,
};

export default function RootLayout() {
  const [client] = useState(() => new QueryClient({ defaultOptions: { queries: { retry: 1, staleTime: 30_000 } } }));
  // "Hind", the website's font, before anything is drawn (so text never jumps from the phone's font to Hind).
  const [loaded, failed] = useFonts({ Hind_300Light, Hind_400Regular, Hind_500Medium, Hind_600SemiBold, Hind_700Bold });
  useEffect(() => {
    if (loaded || failed) void SplashScreen.hideAsync();
  }, [loaded, failed]);
  if (!loaded && !failed) return null;

  return (
    <SafeAreaProvider>
      <QueryClientProvider client={client}>
        <LangProvider>
        <DialogProvider>
        <AuthProvider>
        <ChildProvider>
          <StatusBar style="light" />
          <Screens />
        </ChildProvider>
        </AuthProvider>
        </DialogProvider>
        </LangProvider>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}

/**
 * The one place that leaves the signed-in pages: when nobody is signed in (Log out, or the login ended on the server)
 * and a private page is open, the whole history is closed and the sign-in page opens — once, from here only.
 * (Screens and layouts never navigate on sign-out themselves: two navigations at once looped and froze the app.)
 */
function useSignedOutGuard() {
  const { phase } = useAuth();
  const path = usePathname();
  useEffect(() => {
    if (phase !== "signedOut" || path === "/" || path === "/signin") return;
    if (router.canDismiss()) router.dismissAll();
    router.replace("/signin"); // straight to sign-in, with the school code already filled in
  }, [phase, path]);
}

/**
 * Audit log: every screen opened while signed in, with its route params (a result's or a question's id) and, for a
 * parent, which child the screen is about.
 */
function useScreenTracking() {
  const { phase, me } = useAuth();
  const { current } = useChild();
  const path = usePathname();
  const params = useGlobalSearchParams();
  const paramsKey = JSON.stringify(params);
  const childId = me?.kind === "guardian" ? (current?.id ?? null) : null;
  // On only while someone is signed in (declared first, so it is on before the first screen below is recorded).
  useEffect(() => setActivityTracking(phase === "signedIn"), [phase]);
  useEffect(() => {
    if (phase !== "signedIn") return;
    const meta: Record<string, string> = {};
    for (const [k, v] of Object.entries(JSON.parse(paramsKey) as Record<string, string | string[]>)) meta[k] = Array.isArray(v) ? v.join(",") : v;
    if (childId) meta.child_id = childId;
    trackScreen(path, meta);
  }, [phase, path, paramsKey, childId]);
}

/** The screens, with inner-page titles in the chosen language. */
function Screens() {
  const { t } = useLang();
  useSignedOutGuard();
  usePushSetup();
  useScreenTracking();
  // The translate button on inner pages too (top right), as on every tab.
  const h = { ...header, headerRight: () => <LanguageMenu /> };
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: C.ground } }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="signin" />
      <Stack.Screen name="change-password" />
      <Stack.Screen name="(student)" />
      <Stack.Screen name="(parent)" />
      <Stack.Screen name="choose-child" />
      <Stack.Screen name="pay/[id]" options={{ ...h, title: t("Pay fees", "फ़ीस भुगतान") }} />
      <Stack.Screen name="receipt/[id]" options={{ ...h, title: t("Fee receipt", "फ़ीस रसीद") }} />
      <Stack.Screen name="parent-edit" options={{ ...h, title: t("Edit my details", "मेरी जानकारी बदलें") }} />
      <Stack.Screen name="child-edit" options={{ ...h, title: t("Edit child's details", "बच्चे की जानकारी बदलें") }} />
      <Stack.Screen name="parent-add" options={{ ...h, title: t("Add parent", "अभिभावक जोड़ें") }} />
      {/* These pages draw the same header as every section (top bar + title), so no stack header */}
      <Stack.Screen name="queries" options={{ ...h, title: t("Ask the school", "स्कूल से पूछें") }} />
      <Stack.Screen name="query-new" options={{ ...h, title: t("New question", "नया सवाल") }} />
      <Stack.Screen name="query/[id]" options={{ ...h, title: t("Question", "सवाल") }} />
      <Stack.Screen name="result/[id]" />
      <Stack.Screen name="profile-edit" options={{ ...h, title: t("Edit my details", "मेरी जानकारी बदलें") }} />
      {/* Help draws the same header as every section (top bar + title), so no stack header */}
      <Stack.Screen name="help" />
    </Stack>
  );
}