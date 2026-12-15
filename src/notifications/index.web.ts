// Browser reminders: they sound while the app is open. With the app closed, the calendar file (RF-18) is the reliable way.
import { play } from "../platform/feedback";
import { createReminderScheduler } from "./scheduler.ts";
import { createWebCenter } from "./webCenter.ts";

export const reminders = createReminderScheduler(createWebCenter(globalThis, Date.now, () => play("reminder")));
