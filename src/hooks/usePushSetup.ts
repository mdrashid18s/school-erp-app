import { useQueryClient } from "@tanstack/react-query";
import * as Notifications from "expo-notifications";
import { router } from "expo-router";
import { useEffect, useRef } from "react";
import { useAuth } from "../auth/AuthProvider";
import { useChild } from "../parent/ChildProvider";
import { openSavedPdf } from "../pdf";
import { registerForPush, type PushTarget } from "../push";

/**
 * Push notifications for the signed-in person, set up once in the root layout:
 * - registers this phone after sign-in (not while a temporary password must still be changed);
 * - a notification arriving while the app is open refreshes the data on screen (new notice, reply, absence);
 * - tapping a notification (also one that opened the app) goes to its page, and for a parent switches to that child.
 */
export function usePushSetup() {
  const { phase, me } = useAuth();
  const { choose, kids } = useChild();
  const qc = useQueryClient();
  const last = Notifications.useLastNotificationResponse();
  const handled = useRef<string | null>(null);
  const ready = phase === "signedIn" && !!me && !me.must_reset_password;

  useEffect(() => {
    if (ready) void registerForPush();
  }, [ready, me?.id]);

  useEffect(() => {
    const sub = Notifications.addNotificationReceivedListener(() => void qc.invalidateQueries());
    return () => sub.remove();
  }, [qc]);

  useEffect(() => {
    if (!ready || !last || last.actionIdentifier !== Notifications.DEFAULT_ACTION_IDENTIFIER) return;
    const key = last.notification.request.identifier;
    if (handled.current === key) return;
    handled.current = key;
    Notifications.clearLastNotificationResponse();

    const d = (last.notification.request.content.data ?? {}) as PushTarget;
    const parent = me?.kind === "guardian";
    // Only a child of this parent (a notification from an earlier login on this phone is ignored).
    if (parent && d.child && kids.some((k) => k.id === d.child)) choose(d.child);

    switch (d.screen) {
      case "pdf": // "PDF downloaded" (made on this phone): open the file
        if (d.uri) void openSavedPdf(d.uri).catch(() => {});
        break;
      case "notices":
        router.push(parent ? "/(parent)/notices" : "/(student)/notices");
        break;
      case "homework":
        router.push(parent ? "/(parent)/homework" : "/(student)/homework");
        break;
      case "attendance":
        if (parent) router.push("/(parent)/attendance");
        break;
      case "fees":
        if (parent) router.push("/(parent)/fees");
        break;
      case "query":
        if (d.id) router.push({ pathname: "/query/[id]", params: { id: d.id } });
        else router.push("/queries");
        break;
    }
  }, [ready, last, me?.kind, kids, choose]);
}
