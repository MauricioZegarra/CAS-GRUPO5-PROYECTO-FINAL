// Browser reminders: they sound while the app is open. With the app closed, the calendar file (RF-18) is the reliable way.
import { createReminderScheduler } from "./scheduler.ts";
import { createWebCenter } from "./webCenter.ts";

export const reminders = createReminderScheduler(createWebCenter(globalThis));
