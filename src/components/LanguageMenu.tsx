import Ionicons from "@expo/vector-icons/Ionicons";
import { useState } from "react";
import { Modal, StyleSheet, View } from "react-native";
import { Pressable } from "@/components/Tap";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { type Lang, useLang } from "../i18n";
import { C } from "../theme";
import { Text } from "./Text";

/** The website's translate button (a big अ with a small A); tapping it drops English / हिंदी down. */
export function LanguageMenu({ dark = false }: { dark?: boolean }) {
  const { lang, setLang, t } = useLang();
  const [open, setOpen] = useState(false);
  const top = useSafeAreaInsets().top;
  const colour = dark ? C.ink : C.white;
  const choose = (l: Lang) => {
    setLang(l);
    setOpen(false);
  };
  return (
    <>
      <Pressable onPress={() => setOpen(true)} hitSlop={8} style={s.btn} accessibilityRole="button" accessibilityLabel={t("Change language", "भाषा बदलें")}>
        <View style={{ width: 26, height: 26 }}>
          <Text style={[s.big, { color: colour }]}>अ</Text>
          <Text style={[s.small, { color: colour }]}>A</Text>
        </View>
      </Pressable>
      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable style={s.backdrop} onPress={() => setOpen(false)}>
          <View style={[s.menu, { top: top + 54 }]}>
            {(["en", "hi"] as const).map((l) => {
              const on = lang === l;
              return (
                <Pressable key={l} onPress={() => choose(l)} style={[s.item, on && { backgroundColor: C.primaryXlight }]} accessibilityRole="menuitem" accessibilityState={{ selected: on }}>
                  <Text style={{ fontSize: 16, fontWeight: on ? "700" : "400", color: on ? C.primaryDark : C.ink }}>{l === "en" ? "English" : "हिंदी"}</Text>
                  {on && <Ionicons name="checkmark" size={18} color={C.primaryDark} />}
                </Pressable>
              );
            })}
          </View>
        </Pressable>
      </Modal>
    </>
  );
}

const s = StyleSheet.create({
  btn: { width: 40, height: 40, borderRadius: 8, alignItems: "center", justifyContent: "center" },
  big: { position: "absolute", left: 0, top: -4, fontSize: 21, fontWeight: "600" },
  small: { position: "absolute", right: 0, bottom: -4, fontSize: 14, fontWeight: "600" },
  backdrop: { flex: 1 },
  menu: { position: "absolute", right: 12, width: 170, backgroundColor: C.white, borderRadius: 14, padding: 6, borderWidth: 1, borderColor: C.line, elevation: 8, shadowColor: "#000", shadowOpacity: 0.15, shadowRadius: 12 },
  item: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 12, minHeight: 44, borderRadius: 10 },
});
