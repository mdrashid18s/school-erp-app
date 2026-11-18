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
