// Phone reminders: local notifications at each dose time (RF-03, RNF-02)
import { Platform } from "react-native";
import * as Notifications from "expo-notifications";
import type { Lang } from "./i18n/texts.ts";
import { texts } from "./i18n/texts.ts";
import type { Medication } from "./domain/medication.ts";
import type { Dose } from "./domain/scheduler.ts";
import { MAX_SCHEDULED, upcomingReminders } from "./domain/reminders.ts";

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false,
  }),
});

export async function setupNotifications(lang: Lang): Promise<boolean> {
  try {
    if (Platform.OS === "android") {
      await Notifications.setNotificationChannelAsync("reminders", {
        name: texts(lang).reminder.channel,
        importance: Notifications.AndroidImportance.MAX,
      });
    }
    const current = await Notifications.getPermissionsAsync();
    if (current.granted) return true;
    return (await Notifications.requestPermissionsAsync()).granted;
  } catch {
    return false;
  }
}

/** Replaces all scheduled reminders with the next pending doses. */
export async function rescheduleReminders(meds: Medication[], doses: Dose[], now: Date, lang: Lang): Promise<void> {
  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
    for (const r of upcomingReminders(meds, doses, now, MAX_SCHEDULED, lang)) {
      await Notifications.scheduleNotificationAsync({
        content: { title: r.title, body: r.body },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: r.date, channelId: "reminders" },
      });
    }
  } catch {
    // Without notification permission the dose list keeps working; reminders return when permission is granted.
  }
}
