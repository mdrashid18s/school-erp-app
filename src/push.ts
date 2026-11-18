import AsyncStorage from "@react-native-async-storage/async-storage";
import Constants, { ExecutionEnvironment } from "expo-constants";
import * as Device from "expo-device";
import * as Notifications from "expo-notifications";
import { Platform } from "react-native";
import { api } from "./api/client";

/**
 * Push notifications: after sign-in the phone asks once for permission, gets its Expo push token and tells the server
 * (POST /me/devices); at log out the server forgets the phone (DELETE /me/devices). The server then sends notices,
 * replies and absence alerts to this phone through Expo → Google (FCM) / Apple (APNs).
 *
 * Push needs a real build of the app (EAS Build) with the Expo project id. In Expo Go, on an emulator or without a
 * project id everything here quietly does nothing, so the rest of the app works the same.
 */

const KEY = "push_token";

// A notification that arrives while the app is open still shows at the top, with sound.
Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }),
});

const projectId = (): string | undefined =>
  (Constants.expoConfig?.extra as { eas?: { projectId?: string } } | undefined)?.eas?.projectId ?? Constants.easConfig?.projectId;

/** Real phone, real build (not Expo Go), and the app knows its Expo project. */
export const pushSupported = () => Device.isDevice && Constants.executionEnvironment !== ExecutionEnvironment.StoreClient && !!projectId();

/** Ask for permission (once), get this phone's token and register it for the signed-in person. Never throws. */
export async function registerForPush(): Promise<void> {
  if (!pushSupported()) return;
  try {
    if (Platform.OS === "android") {
      // The channel the server sends to ("default"): heads-up with sound, in the school's blue.
      await Notifications.setNotificationChannelAsync("default", {
        name: "School updates",
        // eslint-disable-next-line import/namespace -- exported by expo-notifications (re-exported types file); TypeScript checks it
        importance: Notifications.AndroidImportance.HIGH,
        lightColor: "#0b68b0",
        vibrationPattern: [0, 200, 120, 200],
      });
    }
    let { status } = await Notifications.getPermissionsAsync();
    if (status !== "granted") status = (await Notifications.requestPermissionsAsync()).status;
    if (status !== "granted") return; // the person said no: nothing is sent, the app works as before

    const { data: token } = await Notifications.getExpoPushTokenAsync({ projectId: projectId() });
    await api("/me/devices", { body: { token, platform: Platform.OS === "ios" ? "ios" : "android" } });
    await AsyncStorage.setItem(KEY, token);
  } catch (e) {
    if (__DEV__) console.warn("push registration", e);
  }
}

/** Log out: the server stops sending to this phone. Called while the login is still valid. Never throws. */
export async function unregisterPush(): Promise<void> {
  try {
    const token = await AsyncStorage.getItem(KEY);
    if (!token) return;
    await AsyncStorage.removeItem(KEY);
    await api("/me/devices", { method: "DELETE", body: { token } });
  } catch {
    // Offline or already logged out on the server: the server also skips switched-off logins and dead phones.
  }
}

/** What a tapped notification asks to open (sent by the server in `data`). */
export type PushTarget = { screen?: string; id?: string; child?: string; uri?: string };
