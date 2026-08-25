import { useEffect, useState } from "react";
import {
  getDayRecord,
  getGoalEntry,
  isGoalDone,
  toDateKey,
  useChallengeData,
} from "@/lib/storage";

const FIRED_KEY = "challenge365-reminders-fired";

export function notificationsSupported(): boolean {
  return typeof window !== "undefined" && "Notification" in window;
}

export function getPermission(): NotificationPermission | "unsupported" {
  return notificationsSupported() ? Notification.permission : "unsupported";
}

export async function requestNotificationPermission(): Promise<NotificationPermission | "unsupported"> {
  if (!notificationsSupported()) return "unsupported";
  try {
    return await Notification.requestPermission();
  } catch {
    return Notification.permission;
  }
}

function readFired(): Record<string, string> {
  try {
    return JSON.parse(window.localStorage.getItem(FIRED_KEY) ?? "{}") as Record<string, string>;
  } catch {
    return {};
  }
}

function markFired(key: string, date: string) {
  const fired = readFired();
  fired[key] = date;
  try {
    window.localStorage.setItem(FIRED_KEY, JSON.stringify(fired));
  } catch {
    // ignore
  }
}

function nowHm(d: Date): string {
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

/**
 * Fires local reminders while the app is open. A reminder fires at most once per
 * day per goal, only if enabled, permission is granted, and the goal is not yet
 * completed.
 */
export function useReminderScheduler() {
  const { data, hydrated } = useChallengeData();

  useEffect(() => {
    if (!hydrated || !notificationsSupported()) return;
    if (!data.settings.notificationsEnabled) return;

    const tick = () => {
      if (Notification.permission !== "granted") return;
      const now = new Date();
      const today = toDateKey(now);
      const current = nowHm(now);
      const record = getDayRecord(data, today);
      const fired = readFired();

      for (const goal of data.config.goals) {
        if (!data.settings.reminderEnabled[goal.id]) continue;
        const entry = getGoalEntry(record, goal.id);
        if (isGoalDone(goal, entry)) continue;
        if (data.settings.reminderTimes[goal.id] !== current) continue;
        if (fired[goal.id] === today) continue;
        markFired(goal.id, today);
        try {
          new Notification(goal.name, {
            body: `Don't forget your daily ${goal.name.toLowerCase()} goal.`,
            tag: `challenge365-${goal.id}-${today}`,
          });
        } catch {
          // ignore
        }
      }
    };

    tick();
    const id = window.setInterval(tick, 30_000);
    return () => window.clearInterval(id);
  }, [hydrated, data]);
}

export function useNotificationPermission() {
  const [permission, setPermission] = useState<NotificationPermission | "unsupported">("default");
  useEffect(() => {
    setPermission(getPermission());
  }, []);
  return { permission, setPermission };
}
