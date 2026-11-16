import AsyncStorage from "@react-native-async-storage/async-storage";
import { useQueryClient } from "@tanstack/react-query";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { api, ApiError, setUnauthorizedHandler, storage } from "../api/client";
import type { Me, School } from "../api/types";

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
  const clear = useCallback(async () => {
    await storage.setToken(null);
    // Nothing of this person's data may show to whoever signs in next on this phone.
    qc.clear();
    setMe(null);
    setPhase("signedOut");
  }, [qc]);

  // A 401 anywhere (token expired, logged out from the office) brings the person back to sign-in.
  useEffect(() => setUnauthorizedHandler(() => void clear()), [clear]);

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
    setSchoolCode(c);
    setSchool(s);
    setMe(m);
    setSession((n) => n + 1);
    setPhase("signedIn");
    return m;
  }, [qc]);

  const signOut = useCallback(async () => {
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
