import Ionicons from "@expo/vector-icons/Ionicons";
import { Image } from "expo-image";
import { router, usePathname } from "expo-router";
import { RefreshControl, ScrollView, StyleSheet, View } from "react-native";
import { Pressable } from "@/components/Tap";
import { SafeAreaView } from "react-native-safe-area-context";
import { mediaUrl } from "../api/client";
import { useAuth } from "../auth/AuthProvider";
import { C } from "../theme";
import { Text } from "./Text";
import { Initials } from "./ui";
import { LanguageMenu } from "./LanguageMenu";
import { useLang } from "../i18n";
import { familyPath, kidClass, useChild, useFamilyChildId } from "../parent/ChildProvider";
import { shortName } from "../format";
import { BRAND_LOGO } from "./Splash";
import { useApi } from "../hooks/useApi";
import { noticesHref } from "../nav";
import type { NoticeSummary } from "../api/types";

/** The website's top bar: school logo and name with the class line, the announcements bell, and the student's initials. */
export function TopBar() {
  const { school, schoolCode, me } = useAuth();
  const { current } = useChild();
  const logo = mediaUrl(school?.logo_url);
  const name = me?.profile?.name ?? "";
  const { t, hi } = useLang();
  const parent = me?.kind === "guardian";
  const pathname = usePathname();
  const onProfile = pathname.endsWith("/profile");
  // The same cached answer the Announcements page uses (opening a notice refreshes it, so the number goes down).
  const notices = useApi<NoticeSummary>(familyPath(useFamilyChildId(), "/notices/summary"));
  const unseen = (notices.data?.personal.unread ?? 0) + (notices.data?.general.unread ?? 0);
  // A student sees their class; a parent sees which child the pages are about.
  const cls = parent
    ? current ? [shortName(current.name, current.first_name), kidClass(current, hi)].filter(Boolean).join(" · ") : ""
    : [me?.profile?.class_name && `${t("Class", "कक्षा")} ${me.profile.class_name}`, me?.profile?.section_name && `${t("Section", "सेक्शन")} ${me.profile.section_name}`].filter(Boolean).join(" · ");
  return (
    <View style={s.bar}>
      {logo ? (
        <Image source={{ uri: logo, headers: schoolCode ? { "X-School-Code": schoolCode } : undefined }} style={s.logo} contentFit="contain" />
      ) : (
        // A school with no logo of its own shows the School ERP logo.
        <View style={[s.logo, { alignItems: "center", justifyContent: "center" }]}>
          <Image source={BRAND_LOGO} style={{ width: 34, height: 34 }} contentFit="contain" />
        </View>
      )}
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={s.school} numberOfLines={1}>{school?.name ?? "School ERP"}</Text>
        {/* A parent: which child every page is showing ("Viewing: Md Rashid · Class 1-A"). */}
        {cls ? <Text style={s.cls} numberOfLines={1}>{parent ? `${t("Viewing", "देख रहे हैं")}: ${cls}` : cls}</Text> : null}
      </View>
      <LanguageMenu />
      {/* The bell, with how many announcements are not seen yet (both parts); opening one takes it off */}
      <Pressable
        onPress={() => router.push(noticesHref(me?.kind))}
        hitSlop={8} style={s.icon}
        accessibilityLabel={unseen ? `${t("Announcements", "घोषणाएँ")}: ${unseen} ${t("new", "नई")}` : t("Announcements", "घोषणाएँ")}>
        <Ionicons name="notifications-outline" size={22} color={C.white} />
        {unseen > 0 && (
          <View style={s.badge}>
            <Text style={s.badgeText}>{unseen > 9 ? "9+" : unseen}</Text>
          </View>
        )}
      </Pressable>
      {/* The DP opens My Profile; on My Profile, the same DP closes it (back to where they were). */}
      <Pressable
        onPress={() => {
          if (!onProfile) return router.push(parent ? "/(parent)/profile" : "/(student)/profile");
          if (router.canGoBack()) router.back();
          else router.replace(parent ? "/(parent)" : "/(student)");
        }}
        hitSlop={6}
        accessibilityLabel={onProfile ? t("Close My Profile", "मेरी प्रोफ़ाइल बंद करें") : t("My Profile", "मेरी प्रोफ़ाइल")}
        style={onProfile ? s.dpOn : undefined}
      >
        <Initials name={name} size={34} />
      </Pressable>
    </View>
  );
}

/** A tab page: the blue top bar, then the page title (like the web's page header), pull to refresh. */
export function Screen({ title, sub, children, refreshing, onRefresh, right }: {
  title: string;
  sub?: string;
  children: React.ReactNode;
  refreshing?: boolean;
  onRefresh?: () => void;
  right?: React.ReactNode;
}) {
  const { me } = useAuth();
  const { t } = useLang();
  // Every page but the dashboard (home) has a back arrow beside its title.
  const home = usePathname() === "/";
  const back = () => {
    if (router.canGoBack()) router.back();
    else router.replace(me?.kind === "guardian" ? "/(parent)" : "/(student)");
  };
  return (
    <View style={{ flex: 1, backgroundColor: C.ground }}>
      <SafeAreaView edges={["top"]} style={{ backgroundColor: C.primary }}>
        <TopBar />
      </SafeAreaView>
      <ScrollView
        contentContainerStyle={{ padding: 16, paddingBottom: 32, gap: 12 }}
        // A tap on a button works the first time even while the keyboard is open (Help's search box).
        keyboardShouldPersistTaps="handled"
        refreshControl={onRefresh ? <RefreshControl refreshing={!!refreshing} onRefresh={() => onRefresh()} colors={[C.primary]} tintColor={C.primary} /> : undefined}
      >
        <View style={s.head}>
          {!home && (
            <Pressable onPress={back} hitSlop={10} accessibilityRole="button" accessibilityLabel={t("Back", "वापस")} style={({ pressed }) => [s.back, pressed && { opacity: 0.7 }]}>
              <Ionicons name="arrow-back" size={20} color={C.ink} />
            </Pressable>
          )}
          <View style={{ flex: 1 }}>
            <Text style={s.title}>{title}</Text>
            {sub ? <Text style={s.sub}>{sub}</Text> : null}
          </View>
          {right}
        </View>
        {children}
      </ScrollView>
    </View>
  );
}

export const Section = ({ title, right }: { title: string; right?: React.ReactNode }) => (
  <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 6 }}>
    <Text style={{ fontSize: 17, fontWeight: "700", color: C.ink }}>{title}</Text>
    {right}
  </View>
);

const s = StyleSheet.create({
  bar: { flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 14, paddingVertical: 10, backgroundColor: C.primary },
  logo: { width: 36, height: 36, borderRadius: 10, backgroundColor: C.white },
  school: { color: C.white, fontSize: 16, fontWeight: "700" },
  cls: { color: C.primaryXlight, fontSize: 12 },
  icon: { width: 38, height: 38, borderRadius: 8, alignItems: "center", justifyContent: "center" },
  badge: {
    position: "absolute", top: 2, right: 1, minWidth: 18, height: 18, borderRadius: 9, paddingHorizontal: 4,
    backgroundColor: C.amber, borderWidth: 2, borderColor: C.primary, alignItems: "center", justifyContent: "center",
  },
  badgeText: { color: C.primaryDark, fontSize: 10, fontWeight: "800", lineHeight: 12 },
  // On My Profile the DP gets a white ring, so it reads as "open" (tap again to close).
  dpOn: { borderRadius: 20, borderWidth: 2, borderColor: C.white },
  head: { flexDirection: "row", alignItems: "flex-start", gap: 10, marginBottom: 4 },
  // The back arrow on its own (no box), level with the title's line.
  back: { width: 24, height: 32, alignItems: "center", justifyContent: "center" },
  title: { fontSize: 24, fontWeight: "700", color: C.ink },
  sub: { fontSize: 15, color: C.muted, marginTop: 2 },
});
