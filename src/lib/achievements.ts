import {
  type ChallengeData,
  type ChallengeConfig,
  type GoalDef,
  getDayRecord,
  getGoalEntry,
  getGoalStatus,
  isDayCompleted,
  getStreaks,
  parseDateKey,
  toDateKey,
} from "./storage";

export type GoalTotal = {
  id: string;
  name: string;
  icon: string;
  target: number;
  total: number; // summed value across the challenge
  daysCompleted: number; // days this goal was met
};

export type ChallengeTotals = {
  completedDays: number;
  savings: number;
  currentStreak: number;
  longestStreak: number;
  goals: GoalTotal[];
};

/** Compute challenge-wide totals up to (and including) today. */
export function getChallengeTotals(
  data: ChallengeData,
  todayKey: string = toDateKey(new Date()),
): ChallengeTotals {
  const goalTotals: Record<string, GoalTotal> = {};
  for (const g of data.config.goals) {
    goalTotals[g.id] = { id: g.id, name: g.name, icon: g.icon, target: g.target, total: 0, daysCompleted: 0 };
  }

  let completedDays = 0;
  let savings = 0;
  const savingsGoal = data.config.goals.find((g) => g.savings);

  const start = parseDateKey(data.config.startDate);
  for (let i = 1; i <= 365; i++) {
    const d = new Date(start);
    d.setDate(d.getDate() + (i - 1));
    const key = toDateKey(d);
    if (key > todayKey) break;
    const record = getDayRecord(data, key);
    const status = getGoalStatus(record, data.config);
    for (const g of data.config.goals) {
      const entry = getGoalEntry(record, g.id);
      goalTotals[g.id].total += entry.value ?? 0;
      if (status[g.id]) goalTotals[g.id].daysCompleted += 1;
    }
    if (savingsGoal) savings += getGoalEntry(record, savingsGoal.id).value ?? 0;
    if (isDayCompleted(record, data.config)) completedDays += 1;
  }

  const streaks = getStreaks(data, todayKey);
  return {
    completedDays,
    savings,
    currentStreak: streaks.current,
    longestStreak: streaks.longest,
    goals: data.config.goals.map((g) => goalTotals[g.id]),
  };
}

export type Achievement = {
  id: string;
  emoji: string;
  title: string;
  description: string;
  group: "Milestones" | "Streaks" | "Savings";
  progress: number; // 0..1
  current: number;
  goal: number;
  unlocked: boolean;
};

function make(
  id: string,
  emoji: string,
  title: string,
  description: string,
  group: Achievement["group"],
  current: number,
  goal: number,
): Achievement {
  const progress = goal > 0 ? Math.min(1, current / goal) : 0;
  return { id, emoji, title, description, group, progress, current, goal, unlocked: current >= goal };
}

/** The 8 achievements defined in ARD Section 12. */
export function getAchievements(totals: ChallengeTotals): Achievement[] {
  return [
    make("first-day", "🏁", "First Day", "Complete Day 1", "Milestones", totals.completedDays, 1),
    make("streak-7", "🔥", "7-Day Streak", "7 perfect days in a row", "Streaks", totals.longestStreak, 7),
    make("streak-30", "🔥", "30-Day Streak", "30 perfect days in a row", "Streaks", totals.longestStreak, 30),
    make("days-100", "🏆", "100 Days", "Complete 100 challenge days", "Milestones", totals.completedDays, 100),
    make("savings-10k", "💰", "৳10,000 Saved", "Reach ৳10,000 in savings", "Savings", totals.savings, 10000),
    make("savings-50k", "💰", "৳50,000 Saved", "Reach ৳50,000 in savings", "Savings", totals.savings, 50000),
    make("savings-100k", "💰", "৳100,000 Saved", "Reach ৳100,000 in savings", "Savings", totals.savings, 100000),
    make("days-365", "👑", "365 Days Completed", "Complete all 365 days", "Milestones", totals.completedDays, 365),
  ];
}

export function formatAchievementProgress(a: Achievement): string {
  const fmt = (n: number) =>
    a.group === "Savings" ? `৳${Math.round(n).toLocaleString("en-BD")}` : `${Math.floor(n)}`;
  return `${fmt(Math.min(a.current, a.goal))} / ${fmt(a.goal)}`;
}
