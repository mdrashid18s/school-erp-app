import AsyncStorage from "@react-native-async-storage/async-storage";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

export type Lang = "en" | "hi";

type Ctx = {
  lang: Lang;
  setLang: (l: Lang) => void;
  /** The text in the chosen language: t("Homework", "गृहकार्य"). */
  t: (en: string, hi: string) => string;
  hi: boolean;
};

const LangContext = createContext<Ctx>({ lang: "en", setLang: () => {}, t: (en) => en, hi: false });
const KEY = "lang";

/** English / हिंदी for the whole app, like the website's translate menu. The choice is remembered on the phone. */
export function LangProvider({ children }: { children: React.ReactNode }) {
  const [lang, set] = useState<Lang>("en");
  useEffect(() => {
    AsyncStorage.getItem(KEY).then((v) => v === "hi" && set("hi")).catch(() => {});
  }, []);
  const setLang = useCallback((l: Lang) => {
    set(l);
    AsyncStorage.setItem(KEY, l).catch(() => {});
  }, []);
  const value = useMemo<Ctx>(() => ({ lang, setLang, t: (en, hi) => (lang === "hi" ? hi : en), hi: lang === "hi" }), [lang, setLang]);
  return <LangContext.Provider value={value}>{children}</LangContext.Provider>;
}

export const useLang = () => useContext(LangContext);

/** Dates in the chosen language: "15 Nov 2026" / "15 नव॰ 2026". */
export const dateLocale = (hi: boolean) => (hi ? "hi-IN" : "en-IN");
