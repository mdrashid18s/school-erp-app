import AsyncStorage from "@react-native-async-storage/async-storage";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { Kid } from "../api/types";
import { useAuth } from "../auth/AuthProvider";

type Ctx = {
  kids: Kid[];
  /** The child every parent page is about (null for students, or a parent with no active child). */
  current: Kid | null;
  choose: (id: string) => void;
  /** A parent of two or more children picks one first, once per sign-in (like the website). */
  mustChoose: boolean;
  /** False until the remembered choice has been read from the phone. */
  ready: boolean;
};

const ChildContext = createContext<Ctx>({ kids: [], current: null, choose: () => {}, mustChoose: false, ready: true });
const NO_KIDS: Kid[] = [];
const childKey = (userId: string) => `parent.child.${userId}`;
/** Removed at every sign-in by AuthProvider, so a parent of several children chooses again. */
const chosenKey = (userId: string) => `parent.chosen.${userId}`;

type Saved = { key: string; id: string | null; chosen: boolean };

/**
 * The parent's "current child", the same on every page. The child is remembered on the phone (the default next time);
 * "already chosen" lasts until the next sign-in, so reopening the app does not ask again.
 */
export function ChildProvider({ children }: { children: React.ReactNode }) {
  const { me, session } = useAuth();
  const userId = me?.kind === "guardian" ? me.id : null;
  const kids = me?.kind === "guardian" ? (me.children ?? NO_KIDS) : NO_KIDS;
  // Which sign-in the saved choice belongs to.
  const key = userId ? `${userId}:${session}` : null;
  const [saved, setSaved] = useState<Saved | null>(null);

  useEffect(() => {
    if (!userId || !key) return;
    let live = true;
    Promise.all([AsyncStorage.getItem(childKey(userId)), AsyncStorage.getItem(chosenKey(userId))])
      .then(([id, chosen]) => live && setSaved({ key, id, chosen: chosen === "1" }))
      .catch(() => live && setSaved({ key, id: null, chosen: false }));
    return () => {
      live = false;
    };
  }, [userId, key]);

  const choose = useCallback(
    (next: string) => {
      if (!userId || !key) return;
      setSaved({ key, id: next, chosen: true });
      AsyncStorage.multiSet([[childKey(userId), next], [chosenKey(userId), "1"]]).catch(() => {});
    },
    [userId, key],
  );

  const ready = !key || saved?.key === key;
  const mine = ready && saved?.key === key ? saved : null;
  const current = kids.find((k) => k.id === mine?.id) ?? kids[0] ?? null;
  const value = useMemo<Ctx>(
    () => ({ kids, current, choose, mustChoose: ready && kids.length > 1 && !mine?.chosen, ready }),
    [kids, current, choose, ready, mine],
  );
  return <ChildContext.Provider value={value}>{children}</ChildContext.Provider>;
}

export const useChild = () => useContext(ChildContext);

/**
 * Whose school data the family pages show: a parent's current child, or the signed-in student themself.
 * Every such page calls the same API with it: /family/children/{id}/… (the server checks it is allowed).
 */
export function useFamilyChildId(): string | null {
  const { me } = useAuth();
  const { current } = useChild();
  return me?.kind === "guardian" ? (current?.id ?? null) : me?.kind === "student" ? (me.profile?.id ?? null) : null;
}

/** "/family/children/{id}/results?list=1" for the current child (null until it is known). */
export const familyPath = (childId: string | null, rest: string) => (childId ? `/family/children/${childId}${rest}` : null);

/** "Class 2-A" / "कक्षा 2-A" (empty when the child has no class this year). */
export const kidClass = (k: { class_name: string | null; section_name: string | null } | null | undefined, hi: boolean) =>
  k?.class_name ? `${hi ? "कक्षा" : "Class"} ${k.class_name}${k.section_name ? `-${k.section_name}` : ""}` : "";
