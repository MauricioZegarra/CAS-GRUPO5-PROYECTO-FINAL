// Adapter from the NotificationCenter port to expo-notifications. Receives the module, so it is tested without a phone.
import type * as Expo from "expo-notifications";
import { texts } from "../i18n/texts.ts";
import type { NotificationCenter } from "./scheduler.ts";

export type ExpoNotifications = Pick<typeof Expo, "setNotificationHandler" | "setNotificationChannelAsync" | "getPermissionsAsync" | "requestPermissionsAsync"
  | "getExactAlarmPermissionsAsync" | "requestExactAlarmPermissionsAsync" | "cancelAllScheduledNotificationsAsync" | "scheduleNotificationAsync">;

/** Android never changes the sound of an existing channel: a new sound needs a new id. */
const CHANNEL = "doses";
const SOUND = "reminder.wav"; // bundled by the plugin in app.json
const IMPORTANCE_MAX: number = 7; // AndroidImportance.MAX
const DATE_TRIGGER: string = "date"; // SchedulableTriggerInputTypes.DATE

export function createExpoCenter(api: ExpoNotifications, os: "ios" | "android", budget: number): NotificationCenter {
  // Without this, a reminder that arrives with the app open is silent.
  api.setNotificationHandler({
    handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }),
  });
  return {
    budget,
    async access(lang, ask) {
      if (os === "android") {
        await api.setNotificationChannelAsync(CHANNEL, { name: texts(lang).reminder.channel, importance: IMPORTANCE_MAX, sound: SOUND });
      }
      let permission = await api.getPermissionsAsync();
      if (!permission.granted && ask) permission = await api.requestPermissionsAsync();
      if (!permission.granted) return permission.canAskAgain ? "unknown" : "denied";
      if (os === "ios") return "granted";
      let exact = (await api.getExactAlarmPermissionsAsync()).granted;
      // Rejects in a build that does not declare the permission (Expo Go): reminders still work, only less exact.
      if (!exact && ask) exact = await api.requestExactAlarmPermissionsAsync().then((r) => r.granted, () => false);
      return exact ? "granted" : "approximate";
    },
    async cancelAll() { await api.cancelAllScheduledNotificationsAsync(); },
    async schedule(r) {
      await api.scheduleNotificationAsync({
        identifier: r.id,
        content: { title: r.title, body: r.body, sound: SOUND, data: { kind: r.kind, doseIds: r.doseIds } },
        // alarmClock: Android delivers it on time even in battery saving mode (DEF-17)
        trigger: { type: DATE_TRIGGER, date: r.date, channelId: CHANNEL, delivery: "alarmClock" } as Expo.DateTriggerInput,
      });
    },
  };
}
