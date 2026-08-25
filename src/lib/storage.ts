import { useEffect, useState } from "react";
import { DEFAULT_GOALS, freshDefaultGoals, type GoalDef } from "./goals";

export type { GoalDef, GoalType } from "./goals";

/** A day's entry for a single goal. */
export type GoalEntry = {
  // "counter": the value entered; "check": 1 when done, 0 when not.
  value: number;
  note?: string;
};

export type ChallengeConfig = {
  startDate: string; // YYYY-MM-DD
  goals: GoalDef[]; // always exactly 4
};

export type DayRecord = {
  date: string;
  goals: Record<string, GoalEntry>; // keyed by goal id
};

export type ChallengeSettings = {
  notificationsEnabled: boolean;
  reminderTimes: Record<string, string>; // keyed by goal id
  reminderEnabled: Record<string, boolean>;
};

export type ChallengeData = {
  version: 2;
  onboardingCompleted: boolean;
  profile: { name: string; avatarUrl?: string };
  config: ChallengeConfig;
  records: Record<string, DayRecord>;
  longestStreak: number;
  achievements: string[];
  settings: ChallengeSettings;
};

export const STORAGE_KEY = "challenge365-data";
const THEME_KEY = "challenge365-theme";

const DEFAULT_REMINDER_TIMES: Record<string, string> = {
  exercise: "08:00",
  german: "10:00",
  business: "14:00",
  savings: "20:00",
};

function defaultReminderTime(g: GoalDef): string {
  return DEFAULT_REMINDER_TIMES[g.id] ?? "09:00";
}

function todayKey(): string {
  return new Date().toISOString().split("T")[0] ?? "";
}

export const DEFAULT_CONFIG: ChallengeConfig = {
  startDate: todayKey(),
  goals: freshDefaultGoals(),
};

function createDefaultData(): ChallengeData {
  return {
    version: 2,
    onboardingCompleted: false,
    profile: { name: "Challenger" },
    config: { startDate: todayKey(), goals: freshDefaultGoals() },
    records: {},
    longestStreak: 0,
    achievements: [],
    settings: {
      notificationsEnabled: false,
      reminderTimes: Object.fromEntries(DEFAULT_GOALS.map((g) => [g.id, defaultReminderTime(g)])),
      reminderEnabled: Object.fromEntries(DEFAULT_GOALS.map((g) => [g.id, true])),
    },
  };
}

// ---------------- v1 -> v2 migration ----------------

type V1Config = { startDate: string; exerciseTarget: number; germanTarget: number; savingsTarget: number };
type V1Record = {
  date: string;
  exerciseMinutes: number;
  germanMinutes: number;
  businessCompleted: boolean;
  businessNote?: string;
  savingsAmount: number;
};

function migrateV1(parsed: {
  version: 1;
  onboardingCompleted?: boolean;
  config: V1Config;
  records: Record<string, V1Record>;
  longestStreak?: number;
  achievements?: string[];
  settings?: { notificationsEnabled?: boolean; reminderTimes?: Record<string, string>; reminderEnabled?: Record<string, boolean> };
}): ChallengeData {
  const goals: GoalDef[] = [
    { id: "exercise", name: "Exercise", icon: "dumbbell", target: parsed.config.exerciseTarget || 60, type: "counter" },
    { id: "german", name: "German Learning", icon: "languages", target: parsed.config.germanTarget || 3, type: "counter" },
    { id: "business", name: "Business", icon: "briefcase", target: 1, type: "check" },
    { id: "savings", name: "Savings", icon: "piggybank", target: parsed.config.savingsTarget || 300, type: "counter", savings: true },
  ];
  const records: Record<string, DayRecord> = {};
  for (const [date, r] of Object.entries(parsed.records ?? {})) {
    records[date] = {
      date,
      goals: {
        exercise: { value: r.exerciseMinutes || 0 },
        german: { value: r.germanMinutes || 0 },
        business: { value: r.businessCompleted ? 1 : 0, note: r.businessNote ?? "" },
        savings: { value: r.savingsAmount || 0 },
      },
    };
  }
  return {
    version: 2,
    onboardingCompleted: parsed.onboardingCompleted ?? false,
    profile: { name: "Challenger" },
    config: { startDate: parsed.config.startDate, goals },
    records,
    longestStreak: parsed.longestStreak ?? 0,
    achievements: parsed.achievements ?? [],
    settings: {
      notificationsEnabled: parsed.settings?.notificationsEnabled ?? false,
      reminderTimes: { ...DEFAULT_REMINDER_TIMES, ...(parsed.settings?.reminderTimes ?? {}) },
      reminderEnabled: { exercise: true, german: true, business: true, savings: true, ...(parsed.settings?.reminderEnabled ?? {}) },
    },
  };
}

/** Scan for a legacy per-user data bucket (pre-removal of the multi-user system). */
function findLegacyKey(): string | null {
  if (typeof window === "undefined") return null;
  for (let i = 0; i < window.localStorage.length; i++) {
    const k = window.localStorage.key(i);
    if (k && k.startsWith("challenge365-data::")) return k;
  }
  return null;
}

function fillDefaults(d: Partial<ChallengeData>): ChallengeData {
  const base = createDefaultData();
  const goals =
    d.config?.goals && d.config.goals.length === 4 ? d.config.goals : base.config.goals;
  const reminderTimes = {
    ...Object.fromEntries(goals.map((g) => [g.id, defaultReminderTime(g)])),
    ...(d.settings?.reminderTimes ?? {}),
  };
  const reminderEnabled = {
    ...Object.fromEntries(goals.map((g) => [g.id, true])),
    ...(d.settings?.reminderEnabled ?? {}),
  };
  return {
    ...base,
    ...d,
    version: 2,
    profile: { name: "Challenger", ...d.profile },
    config: { startDate: d.config?.startDate ?? base.config.startDate, goals },
    settings: {
      notificationsEnabled: d.settings?.notificationsEnabled ?? false,
      reminderTimes,
      reminderEnabled,
    },
    records: d.records ?? {},
    achievements: d.achievements ?? [],
    longestStreak: d.longestStreak ?? 0,
  };
}

export function loadChallengeData(): ChallengeData {
  if (typeof window === "undefined") return createDefaultData();

  let raw = window.localStorage.getItem(STORAGE_KEY);
  let legacyKey: string | null = null;
  if (!raw) {
    legacyKey = findLegacyKey();
    if (legacyKey) raw = window.localStorage.getItem(legacyKey);
  }
  if (!raw) return createDefaultData();

  try {
    const parsed = JSON.parse(raw);
    let data: ChallengeData;
    if (parsed?.version === 1) {
      data = migrateV1(parsed);
      saveChallengeData(data);
    } else {
      data = fillDefaults(parsed as ChallengeData);
    }
    // Adopt a legacy bucket into the single key, then drop the legacy key.
    if (legacyKey) {
      try {
        window.localStorage.removeItem(legacyKey);
      } catch {
        // ignore
      }
    }
    return data;
  } catch {
    return createDefaultData();
  }
}

export function saveChallengeData(data: ChallengeData) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage errors (e.g., private mode / quota).
  }
}

export function exportBackup(): string {
  const data = loadChallengeData();
  let theme = "system";
  try {
    theme = window.localStorage.getItem(THEME_KEY) ?? "system";
  } catch {
    // ignore
  }
  return JSON.stringify({ ...data, theme }, null, 2);
}

export function importBackup(json: string): boolean {
  try {
    const parsed = JSON.parse(json);
    let data: ChallengeData;
    if (parsed?.version === 1) data = migrateV1(parsed);
    else data = fillDefaults(parsed as ChallengeData);
    if (parsed?.theme) {
      try {
        window.localStorage.setItem(THEME_KEY, parsed.theme);
      } catch {
        // ignore
      }
    }
    saveChallengeData(data);
    refreshChallengeData();
    return true;
  } catch {
    return false;
  }
}

export function backupFileName(): string {
  const now = new Date();
  const stamp = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  return `challenge365-backup-${stamp}.json`;
}

export function resetChallengeData() {
  saveChallengeData(createDefaultData());
  refreshChallengeData();
}

export function formatCurrency(amount: number): string {
  return `৳${amount.toLocaleString("en-BD")}`;
}

export function formatDateLabel(date: string | Date): string {
  const d = typeof date === "string" ? new Date(date + "T00:00:00") : date;
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
}

// ---------------- Day / date helpers ----------------

export function toDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function parseDateKey(date: string): Date {
  return new Date(date + "T00:00:00");
}

export function dateForDayNumber(startDate: string, dayNumber: number): string {
  const d = parseDateKey(startDate);
  d.setDate(d.getDate() + (dayNumber - 1));
  return toDateKey(d);
}

export function dayNumberForDate(startDate: string, date: string): number {
  const diff = parseDateKey(date).getTime() - parseDateKey(startDate).getTime();
  return Math.floor(diff / 86400000) + 1;
}

// ---------------- Goal helpers ----------------

export function emptyRecord(date: string): DayRecord {
  return { date, goals: {} };
}

export function getDayRecord(data: ChallengeData, date: string): DayRecord {
  const existing = data.records[date]?.goals ?? {};
  return { date, goals: { ...existing } };
}

export function getGoalEntry(record: DayRecord, goalId: string): GoalEntry {
  return record.goals?.[goalId] ?? { value: 0 };
}

export function isGoalDone(goal: GoalDef, entry: GoalEntry): boolean {
  if (goal.type === "check") return (entry.value ?? 0) >= 1;
  return goal.target > 0 && (entry.value ?? 0) >= goal.target;
}

export function getGoalProgress(goal: GoalDef, entry: GoalEntry): number {
  if (goal.type === "check") return isGoalDone(goal, entry) ? 100 : 0;
  if (goal.target <= 0) return 0;
  return Math.min(100, ((entry.value ?? 0) / goal.target) * 100);
}

/** Returns a map of goalId -> completed? for a day's record. */
export function getGoalStatus(record: DayRecord, config: ChallengeConfig): Record<string, boolean> {
  const out: Record<string, boolean> = {};
  for (const g of config.goals) out[g.id] = isGoalDone(g, getGoalEntry(record, g.id));
  return out;
}

export function getDayProgress(record: DayRecord, config: ChallengeConfig): number {
  const status = getGoalStatus(record, config);
  const done = Object.values(status).filter(Boolean).length;
  return done * 25;
}

export function isDayCompleted(record: DayRecord, config: ChallengeConfig): boolean {
  return getDayProgress(record, config) === 100;
}

/** Format a goal's current-vs-target summary line. */
export function formatGoalSummary(goal: GoalDef, entry: GoalEntry): string {
  if (goal.type === "check") return isGoalDone(goal, entry) ? "Completed" : "Pending";
  if (goal.savings) {
    return `${formatCurrency(entry.value ?? 0)} / ${formatCurrency(goal.target)}`;
  }
  return `${entry.value ?? 0} / ${goal.target}`;
}

/** Persist (or clear) a single day's record. Empty days are removed to keep storage small. */
export function setDayRecord(data: ChallengeData, record: DayRecord): ChallengeData {
  const hasData = Object.values(record.goals).some(
    (e) => (e.value ?? 0) > 0 || (e.note?.trim() ?? "").length > 0,
  );
  const records = { ...data.records };
  if (!hasData) delete records[record.date];
  else records[record.date] = record;
  return { ...data, records };
}

// ---------------- Savings ----------------

export function getSavingsGoal(config: ChallengeConfig): GoalDef | undefined {
  return config.goals.find((g) => g.savings);
}

export function getSavingsTarget(data: ChallengeData): number {
  const g = getSavingsGoal(data.config);
  return g ? g.target * 365 : 0;
}

export function getTotalSavings(data: ChallengeData, upToKey?: string): number {
  const g = getSavingsGoal(data.config);
  if (!g) return 0;
  let total = 0;
  for (const [date, record] of Object.entries(data.records)) {
    if (upToKey && date > upToKey) continue;
    total += getGoalEntry(record, g.id).value ?? 0;
  }
  return total;
}

// ---------------- Day status (calendar) ----------------

export type DayStatus = "completed" | "partial" | "missed" | "today" | "future";

export function getDayStatus(data: ChallengeData, date: string, todayKey: string): DayStatus {
  const progress = getDayProgress(getDayRecord(data, date), data.config);
  if (date === todayKey) return "today";
  if (date > todayKey) return "future";
  if (progress === 100) return "completed";
  if (progress > 0) return "partial";
  return "missed";
}

// ---------------- Reactive store ----------------

let store: ChallengeData | null = null;
const listeners = new Set<(d: ChallengeData) => void>();

function getStore(): ChallengeData {
  if (!store) store = loadChallengeData();
  return store;
}

function setStore(next: ChallengeData, persist = true) {
  store = next;
  if (persist) saveChallengeData(next);
  listeners.forEach((l) => l(next));
}

if (typeof window !== "undefined") {
  window.addEventListener("storage", (e) => {
    if (e.key === STORAGE_KEY || (e.key && e.key.startsWith("challenge365-data::"))) {
      setStore(loadChallengeData(), false);
    }
  });
}

/** Reload from localStorage into the shared store (use after import/reset). */
export function refreshChallengeData() {
  setStore(loadChallengeData(), false);
}

export function useChallengeData() {
  const [data, setData] = useState<ChallengeData>(createDefaultData);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setData(getStore());
    setHydrated(true);
    const listener = (d: ChallengeData) => setData(d);
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  }, []);

  const update = (updater: (prev: ChallengeData) => ChallengeData) => {
    setStore(updater(getStore()));
  };

  const updateDay = (date: string, updater: (prev: DayRecord) => DayRecord) => {
    const current = getStore();
    setStore(setDayRecord(current, updater(getDayRecord(current, date))));
  };

  return { data, update, updateDay, hydrated };
}

// ---------------- Streaks ----------------

function shiftDate(date: string, days: number): string {
  const d = parseDateKey(date);
  d.setDate(d.getDate() + days);
  return toDateKey(d);
}

export function isDateCompleted(data: ChallengeData, date: string): boolean {
  return isDayCompleted(getDayRecord(data, date), data.config);
}

export function getCurrentStreak(data: ChallengeData, todayKey: string): number {
  let cursor = isDateCompleted(data, todayKey) ? todayKey : shiftDate(todayKey, -1);
  let streak = 0;
  while (cursor >= data.config.startDate && isDateCompleted(data, cursor)) {
    streak += 1;
    cursor = shiftDate(cursor, -1);
  }
  return streak;
}

export function getLongestStreak(data: ChallengeData): number {
  const dates = Object.keys(data.records)
    .filter((d) => isDateCompleted(data, d))
    .sort();
  let best = 0;
  let run = 0;
  let prev: string | null = null;
  for (const date of dates) {
    run = prev && shiftDate(prev, 1) === date ? run + 1 : 1;
    if (run > best) best = run;
    prev = date;
  }
  return best;
}

export type StreakInfo = { current: number; longest: number };

export function getStreaks(data: ChallengeData, todayKey: string): StreakInfo {
  const current = getCurrentStreak(data, todayKey);
  const longest = Math.max(data.longestStreak ?? 0, getLongestStreak(data), current);
  return { current, longest };
}
