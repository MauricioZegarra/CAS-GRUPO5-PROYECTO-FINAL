// Phone reminders: local notifications at each dose time (RF-03, RNF-02)
import { Platform } from "react-native";
import * as Notifications from "expo-notifications";
import { REMINDER_BUDGET } from "../domain/reminders.ts";
import { createExpoCenter } from "./expoCenter.ts";
import { createReminderScheduler } from "./scheduler.ts";

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false,
  }),
});

const os = Platform.OS === "ios" ? "ios" : "android";
export const reminders = createReminderScheduler(createExpoCenter(Notifications, os, REMINDER_BUDGET[os]));
