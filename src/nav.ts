import { router, type Href } from "expo-router";

/**
 * Back, safely: to the previous screen when there is one, otherwise to `fallback`. A screen can be the only one in
 * the history (opened from a notification, or the sign-in page after a login ended), and a plain router.back() there
 * does nothing and logs "The action 'GO_BACK' was not handled by any navigator".
 */
export function goBack(fallback: Href): void {
  if (router.canGoBack()) router.back();
  else router.replace(fallback);
}

/**
 * Announcements live inside each portal's tabs (hidden tabs), so the bottom menu stays while they are open.
 * `kind` is the signed-in person's ("guardian" for a parent).
 */
export const noticesHref = (kind: string | undefined): Href => (kind === "guardian" ? "/(parent)/notices" : "/(student)/notices");
export const noticeHref = (kind: string | undefined, id: string): Href =>
  kind === "guardian" ? { pathname: "/(parent)/notice/[id]", params: { id } } : { pathname: "/(student)/notice/[id]", params: { id } };
