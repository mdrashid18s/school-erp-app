import Ionicons from "@expo/vector-icons/Ionicons";
import { createContext, useCallback, useContext, useRef, useState } from "react";
import { Modal, StyleSheet, View } from "react-native";
import { Pressable } from "@/components/Tap";
import { useLang } from "../i18n";
import { C } from "../theme";
import { Text } from "./Text";

type Opts = {
  title: string;
  message?: string;
  confirmText?: string;
  cancelText?: string;
  /** "danger" for remove / log out (red button and icon). */
  tone?: "primary" | "danger";
  icon?: keyof typeof Ionicons.glyphMap;
  /** Only an OK button (a message, not a question). */
  alert?: boolean;
};

const DialogContext = createContext<(o: Opts) => Promise<boolean>>(async () => false);

/** The app's own pop-up (instead of the phone's plain alert): icon, title, message and two clear buttons. */
export function DialogProvider({ children }: { children: React.ReactNode }) {
  const { t } = useLang();
  const [opts, setOpts] = useState<Opts | null>(null);
  const resolver = useRef<((v: boolean) => void) | null>(null);

  const ask = useCallback((o: Opts) => {
    setOpts(o);
    return new Promise<boolean>((resolve) => {
      resolver.current = resolve;
    });
  }, []);
  const close = (v: boolean) => {
    resolver.current?.(v);
    resolver.current = null;
    setOpts(null);
  };

  const danger = opts?.tone === "danger";
  const colour = danger ? C.red : C.primary;
  return (
    <DialogContext.Provider value={ask}>
      {children}
      <Modal visible={!!opts} transparent animationType="fade" statusBarTranslucent onRequestClose={() => close(false)}>
        <Pressable style={s.backdrop} onPress={() => close(false)}>
          <Pressable style={s.card} onPress={() => {}}>
            <View style={[s.iconWrap, { backgroundColor: danger ? C.redBg : C.primaryXlight }]}>
              <Ionicons name={opts?.icon ?? (danger ? "alert-circle-outline" : "information-circle-outline")} size={30} color={colour} />
            </View>
            <Text style={s.title}>{opts?.title}</Text>
            {opts?.message ? <Text style={s.message}>{opts.message}</Text> : null}
            <View style={s.buttons}>
              {!opts?.alert && (
                <Pressable onPress={() => close(false)} style={({ pressed }) => [s.btn, s.cancel, pressed && { opacity: 0.8 }]} accessibilityRole="button">
                  <Text style={{ color: C.ink, fontWeight: "600", fontSize: 15 }}>{opts?.cancelText ?? t("Cancel", "रद्द करें")}</Text>
                </Pressable>
              )}
              <Pressable onPress={() => close(true)} style={({ pressed }) => [s.btn, { backgroundColor: colour }, pressed && { opacity: 0.85 }]} accessibilityRole="button">
                <Text style={{ color: C.white, fontWeight: "700", fontSize: 15 }}>{opts?.confirmText ?? t("OK", "ठीक है")}</Text>
              </Pressable>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </DialogContext.Provider>
  );
}

/** const confirm = useDialog(); if (await confirm({ title: "Remove?", tone: "danger" })) … */
export const useDialog = () => useContext(DialogContext);

const s = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: "rgba(10, 25, 45, 0.55)", alignItems: "center", justifyContent: "center", padding: 24 },
  card: { width: "100%", maxWidth: 380, backgroundColor: C.white, borderRadius: 24, padding: 22, alignItems: "center" },
  iconWrap: { width: 60, height: 60, borderRadius: 30, alignItems: "center", justifyContent: "center", marginBottom: 12 },
  title: { fontSize: 19, fontWeight: "700", color: C.ink, textAlign: "center" },
  message: { fontSize: 15, color: C.muted, textAlign: "center", marginTop: 6, lineHeight: 21 },
  buttons: { flexDirection: "row", gap: 10, marginTop: 20, alignSelf: "stretch" },
  btn: { flex: 1, minHeight: 48, borderRadius: 12, alignItems: "center", justifyContent: "center", paddingHorizontal: 12 },
  cancel: { backgroundColor: C.wash, borderWidth: 1, borderColor: C.edge },
});
