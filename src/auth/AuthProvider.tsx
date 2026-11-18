import AsyncStorage from "@react-native-async-storage/async-storage";
import { useQueryClient } from "@tanstack/react-query";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { AppState } from "react-native";
import { api, ApiError, setUnauthorizedHandler, storage } from "../api/client";
import type { Me, School } from "../api/types";
import { resetSession } from "../api/secure";
import { unregisterPush } from "../push";
import { flushActivity, setActivityTracking } from "../activity";
import { useDialog } from "../components/Dialog";
import { useLang } from "../i18n";

type Phase = "loading" | "signedOut" | "signedIn";

type Auth = {
  phase: Phase;
  me: Me | null;
  school: School | null;
  schoolCode: string | null;
  /** Counts sign-ins in this app run (0 = opened already signed in). */
  session: number;
  /** Checks a school code with the server: the school's name and logo, or an ApiError (404 = no such school). */
  checkSchool: (code: string) => Promise<School>;
  /** Signs in to that school. Throws ApiError with the server's reason when it fails. */
  signIn: (code: string, identifier: string, password: string) => Promise<Me>;
  signOut: () => Promise<void>;
  refresh: () => Promise<void>;
};

const Ctx = createContext<Auth | null>(null);

export const normaliseCode = (c: string) => c.trim().toUpperCase();

/** The app is for families: students and parents. Staff logins are told to use the website. */
export class StaffLoginError extends Error {}

const isFamily = (m: Me) => m.kind === "student" || m.kind === "guardian";

/** Where a signed-in person starts: the parent portal or the student portal. */
export const homeHref = (m: Me | null) => (m?.kind === "guardian" ? "/(parent)" : "/(student)") as "/(parent)" | "/(student)";

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [phase, setPhase] = useState<Phase>("loading");
  const [me, setMe] = useState<Me | null>(null);
  const [school, setSchool] = useState<School | null>(null);
  const [schoolCode, setSchoolCode] = useState<string | null>(null);
  // Goes up with every sign-in, so per-sign-in choices (a parent's "which child") start afresh.
  const [session, setSession] = useState(0);

  const qc = useQueryClient();
  const dialog = useDialog();
  const { t } = useLang();
  // The phase right now (state updates later), and whether this login is already ending (Log out pressed, or the
  // popup already shown), so two "login ended" signals at once, or a Log out, never show a second popup.
  const phaseRef = useRef(phase);
  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);
  const ending = useRef(false);

  const clear = useCallback(async () => {
    ending.current = true;
    await storage.setToken(null);
    // A new login starts with a new secure session (new keys).
    await resetSession();
    // Nothing of this person's data may show to whoever signs in next on this phone.
    qc.clear();
    setMe(null);
    setPhase("signedOut");
  }, [qc]);

  /**
   * The login ended without the person pressing Log out (its time ran out, or the office signed them out): back to
   * sign-in, with a popup saying why, so it never looks like the app just closed by itself.
   */
  const expire = useCallback(async () => {
    const wasSignedIn = phaseRef.current === "signedIn" && !ending.current;
    await clear();
    if (!wasSignedIn) return;
    void dialog({
      alert: true,
      icon: "time-outline",
      title: t("Session expired", "सत्र समाप्त हो गया"),
      message: t(
        "You were signed out for your safety because your session timed out. Please sign in again to continue.",
        "सुरक्षा के लिए आपका सत्र समाप्त होने पर आपको साइन आउट कर दिया गया। जारी रखने के लिए कृपया फिर से साइन इन करें।",
      ),
      confirmText: t("Sign in again", "फिर से साइन इन करें"),
    });
  }, [clear, dialog, t]);

  // A 401 anywhere (token expired, logged out from the office) brings the person back to sign-in.
  useEffect(() => setUnauthorizedHandler(() => void expire()), [expire]);
  // The login ends at a set time: sign out right then, even if nothing is loading. Timers stop while the app is in
  // the background, so the time is checked again whenever it comes back to the front.
  const expiresAt = me?.token_expires_at ? Date.parse(me.token_expires_at) : NaN;
  useEffect(() => {
    if (phase !== "signedIn" || Number.isNaN(expiresAt)) return;
    const check = () => {
      if (Date.now() >= expiresAt) void expire();
    };
    const timer = setTimeout(check, Math.max(0, expiresAt - Date.now()) + 500);
    const sub = AppState.addEventListener("change", (s) => s === "active" && check());
    return () => {
      clearTimeout(timer);
      sub.remove();
    };
  }, [phase, expiresAt, expire]);

  // On start: a saved login is checked with the server.
  useEffect(() => {
    (async () => {
      const [token, code] = await Promise.all([storage.token(), storage.school()]);
      setSchoolCode(code);
      if (!token || !code) return setPhase("signedOut");
      try {
        const [s, m] = await Promise.all([api<School>("/school"), api<Me>("/me")]);
        if (!isFamily(m)) throw new StaffLoginError();
        setSchool(s);
        setMe(m);
        setPhase("signedIn");
      } catch {
        await clear();
      }
    })();
  }, [clear]);

  const checkSchool = useCallback(async (code: string) => {
    return api<School>("/school", { school: normaliseCode(code), auth: false });
  }, []);

  const signIn = useCallback(async (code: string, identifier: string, password: string) => {
    const c = normaliseCode(code);
    const r = await api<{ token: string }>("/auth/login", { school: c, auth: false, body: { identifier: identifier.trim(), password } });
    await Promise.all([storage.setToken(r.token), storage.setSchool(c)]);
    qc.clear(); // a fresh start for this person
    const [s, m] = await Promise.all([api<School>("/school"), api<Me>("/me")]);
    if (!isFamily(m)) {
      await api("/auth/logout", { method: "POST", body: {} }).catch(() => {});
      await storage.setToken(null);
      throw new StaffLoginError();
    }
    // A parent of several children chooses again after every sign-in (as on the website).
    await AsyncStorage.removeItem(`parent.chosen.${m.id}`).catch(() => {});
    ending.current = false; // a new login: its own end will show the popup again
    setSchoolCode(c);
    setSchool(s);
    setMe(m);
    setSession((n) => n + 1);
    setPhase("signedIn");
    return m;
  }, [qc]);

  const signOut = useCallback(async () => {
    ending.current = true; // the person chose to leave: no "session expired" popup
    await flushActivity(); // the last screens and presses (the Log out press too), while the login still works
    setActivityTracking(false);
    await unregisterPush(); // first, while the login still works: this phone stops getting this person's notifications
    await api("/auth/logout", { method: "POST", body: {} }).catch(() => {});
    await clear();
  }, [clear]);

  const refresh = useCallback(async () => {
    try {
      setMe(await api<Me>("/me"));
    } catch (e) {
      if (!(e instanceof ApiError)) throw e;
    }
  }, []);

  const value = useMemo(() => ({ phase, me, school, schoolCode, session, checkSchool, signIn, signOut, refresh }), [phase, me, school, schoolCode, session, checkSchool, signIn, signOut, refresh]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useAuth outside AuthProvider");
  return v;
}
