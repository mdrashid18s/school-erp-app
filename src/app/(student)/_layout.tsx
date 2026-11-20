import Ionicons from "@expo/vector-icons/Ionicons";
import { Redirect } from "expo-router";
import type { ColorValue } from "react-native";
import { Tabs } from "expo-router/js-tabs";
import type { Entitlements } from "@/api/types";
import { useAuth } from "@/auth/AuthProvider";
import { Loading } from "@/components/ui";
import { useApi } from "@/hooks/useApi";
import { useLang } from "@/i18n";
import { C } from "@/theme";

type IconName = keyof typeof Ionicons.glyphMap;

/** A page inside the tabs (the bottom menu stays) that has no button of its own in that menu. */
const NO_BUTTON = { tabBarButton: () => null, tabBarItemStyle: { display: "none" as const } };
function icon(name: IconName, active: IconName) {
  function TabIcon({ color, focused }: { color: ColorValue; focused: boolean }) {
    return <Ionicons name={focused ? active : name} size={24} color={(color as string | null) ?? C.muted} />;
  }
  return TabIcon;
}

/**
 * The student portal: the same five tabs as the website's phone view (Today, Homework, Results, Timetable, Profile).
 * A tab whose module the school has switched off is hidden, as in the parent portal.
 */
export default function StudentLayout() {
  const { phase, me } = useAuth();
  const { t } = useLang();
  const ent = useApi<Entitlements>(phase === "signedIn" && me?.kind === "student" ? "/me/entitlements" : null);
  if (phase === "loading") return <Loading />;
  // Signed out: the root layout closes these pages (useSignedOutGuard); never navigate from here too.
  if (phase !== "signedIn") return <Loading />;
  if (me?.must_reset_password) return <Redirect href="/change-password" />;
  // A parent's login opens the parent portal, never the student one.
  if (me?.kind === "guardian") return <Redirect href="/(parent)" />;

  // Until the school's modules are known, show every tab (the pages themselves handle a switched-off module).
  const on = (m: string) => !ent.data || ent.data.modules.includes(m);

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: C.primary,
        tabBarInactiveTintColor: C.muted,
        tabBarLabelStyle: { fontSize: 12, fontFamily: "Hind_600SemiBold" },
        tabBarStyle: { height: 64, paddingTop: 6, paddingBottom: 8, borderTopColor: C.line },
        sceneStyle: { backgroundColor: C.ground },
      }}
    >
      <Tabs.Screen name="index" options={{ title: t("Dashboard", "डैशबोर्ड"), tabBarIcon: icon("grid-outline", "grid") }} />
      <Tabs.Screen name="homework" options={{ title: t("Homework", "गृहकार्य"), tabBarIcon: icon("book-outline", "book") }} />
      <Tabs.Screen name="results" options={{ title: t("Results", "परिणाम"), tabBarIcon: icon("bar-chart-outline", "bar-chart"), href: on("report_cards") ? undefined : null }} />
      <Tabs.Screen name="timetable" options={{ title: t("Timetable", "समय-सारणी"), tabBarIcon: icon("time-outline", "time"), href: on("timetable") ? undefined : null }} />
      <Tabs.Screen name="profile" options={{ title: t("Profile", "प्रोफ़ाइल"), tabBarIcon: icon("person-outline", "person") }} />
      {/* Tabs with no button: Announcements open with the bottom menu still showing. (Not `href: null`: in this
          expo-router that makes a tab "hidden" and refuses to open it.) */}
      <Tabs.Screen name="notices" options={NO_BUTTON} />
      <Tabs.Screen name="notice/[id]" options={NO_BUTTON} />
      <Tabs.Screen name="my-details" options={NO_BUTTON} />
    </Tabs>
  );
}
