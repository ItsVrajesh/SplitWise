import AsyncStorage from "@react-native-async-storage/async-storage";
import Constants from "expo-constants";
import { Platform } from "react-native";
import { supabase } from "./data";

export const phoneAlertsAvailable =
  Platform.OS !== "web" &&
  Constants.executionEnvironment !== "storeClient" &&
  Boolean(supabase);
const deviceKey = "orbit.split-alert-device.v1";
export async function registeredDevice(): Promise<string | null> {
  return AsyncStorage.getItem(deviceKey);
}
async function register(token: string, enabled: boolean) {
  if (!supabase) throw new Error("Sign in to enable phone alerts.");
  const { error } = await supabase.rpc("set_split_alert_device", {
    p_token: token,
    p_enabled: enabled,
  });
  if (error)
    throw new Error(
      "Couldn’t save the notification setting. Check your connection and try again.",
    );
}
export async function disablePhoneAlerts() {
  const token = await registeredDevice();
  if (!token) return;
  await register(token, false);
  await AsyncStorage.removeItem(deviceKey);
}
export async function enablePhoneAlerts() {
  if (!phoneAlertsAvailable)
    throw new Error("Phone alerts require the installed mobile app.");
  const n = await import("expo-notifications");
  if (Platform.OS === "android") {
    await n.setNotificationChannelAsync("split-updates-v1", {
      name: "New expense splits",
      importance: n.AndroidImportance.HIGH,
      sound: "orbit_ripple.wav",
    });
  }
  let permission = await n.getPermissionsAsync();
  if (!permission.granted) permission = await n.requestPermissionsAsync();
  if (!permission.granted)
    throw new Error(
      "Allow notifications for Orbit Split in your phone settings.",
    );
  const old = await registeredDevice();
  const projectId =
    Constants.easConfig?.projectId ??
    Constants.expoConfig?.extra?.eas?.projectId;
  let token: string;
  try {
    token = (await n.getExpoPushTokenAsync({ projectId })).data;
  } catch {
    throw new Error(
      "This phone could not register for push. Check your connection and that push messaging is configured for this build.",
    );
  }
  if (old && old !== token) await disablePhoneAlerts();
  await register(token, true);
  try {
    await AsyncStorage.setItem(deviceKey, token);
  } catch (e) {
    await register(token, false);
    throw e;
  }
}

export async function configureForegroundPush() {
  if (!phoneAlertsAvailable) return;
  const n = await import("expo-notifications");
  n.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: false,
      shouldShowList: false,
      shouldPlaySound: false,
      shouldSetBadge: false,
    }),
  });
}
