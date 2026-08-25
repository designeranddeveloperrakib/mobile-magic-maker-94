import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo } from "react";
import { MobileShell } from "@/components/mobile-shell";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { ShareButton } from "@/components/share-button";
import { GoalIcon } from "@/components/goal-icon";
import {
  useChallengeData,
  toDateKey,
  dateForDayNumber,
  getDayRecord,
  getGoalStatus,
  getGoalEntry,
  isDayCompleted,
  getStreaks,
  formatCurrency,
  parseDateKey,
  getSavingsGoal,
} from "@/lib/storage";

export const Route = createFileRoute("/monthly")({
  head: () => ({
    meta: [
      { title: "Monthly Report — Challenge 365" },
      {
        name: "description",
        content: "Month-by-month summaries of completed days, goal performance, savings and streaks.",
      },
      { property: "og:title", content: "Monthly Report — Challenge 365" },
      { property: "og:description", content: "Monthly progress summaries for your 365-day challenge." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: MonthlyPage,
});

type MonthSummary = {
  key: string;
  label: string;
  daysElapsed: number;
  completedDays: number;
  missedDays: number;
  savings: number;
  goalDays: Record<string, number>;
};

function MonthlyPage() {
  const { data, hydrated } = useChallengeData();
  const todayKey = toDateKey(new Date());
  const streaks = getStreaks(data, todayKey);
  const savingsGoal = getSavingsGoal(data.config);

  const months = useMemo<MonthSummary[]>(() => {
    const map = new Map<string, MonthSummary>();
    for (let dayNumber = 1; dayNumber <= 365; dayNumber++) {
      const date = dateForDayNumber(data.config.startDate, dayNumber);
      if (date > todayKey) break;
      const key = date.slice(0, 7);
      let month = map.get(key);
      if (!month) {
        month = {
          key,
          label: parseDateKey(date).toLocaleDateString("en-GB", { month: "long", year: "numeric" }),
          daysElapsed: 0,
          completedDays: 0,
          missedDays: 0,
          savings: 0,
          goalDays: Object.fromEntries(data.config.goals.map((g) => [g.id, 0])),
        };
        map.set(key, month);
      }
      const record = getDayRecord(data, date);
      const status = getGoalStatus(record, data.config);
      month.daysElapsed += 1;
      if (isDayCompleted(record, data.config)) month.completedDays += 1;
      else month.missedDays += 1;
      if (savingsGoal) month.savings += getGoalEntry(record, savingsGoal.id).value ?? 0;
      for (const g of data.config.goals) if (status[g.id]) month.goalDays[g.id] += 1;
    }
    return [...map.values()].reverse();
  }, [data, todayKey, savingsGoal]);

  if (!hydrated) {
    return (
      <MobileShell>
        <div className="flex h-64 items-center justify-center text-sm text-muted-foreground">Loading…</div>
      </MobileShell>
    );
  }

  const totalCompleted = months.reduce((s, m) => s + m.completedDays, 0);
  const overall = Math.round((totalCompleted / 365) * 100);

  const shareLines = [
    { label: "Completed days", value: `${totalCompleted}`, accent: true },
    { label: "Overall progress", value: `${overall}%` },
    { label: "Current streak", value: `${streaks.current} days` },
    { label: "Longest streak", value: `${streaks.longest} days` },
  ];

  return (
    <MobileShell>
      <div className="space-y-5">
        <header className="flex items-start justify-between gap-2">
          <div className="space-y-1">
            <h1 className="text-2xl font-bold tracking-tight">Monthly Report</h1>
            <p className="text-sm text-muted-foreground">Your progress summarised month by month.</p>
          </div>
          <ShareButton title="Monthly Progress" lines={shareLines} label="Share" />
        </header>

        <div className="flex gap-2">
          <Link
            to="/weekly"
            className="shrink-0 rounded-full border border-border px-3 py-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"
          >
            Weekly
          </Link>
          <Link
            to="/history"
            className="shrink-0 rounded-full border border-border px-3 py-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"
          >
            History
          </Link>
        </div>

        {months.length === 0 ? (
          <p className="py-10 text-center text-sm text-muted-foreground">
            Your monthly summaries appear once the challenge starts.
          </p>
        ) : (
          <div className="space-y-4">
            {months.map((m) => {
              const rate = m.daysElapsed ? Math.round((m.completedDays / m.daysElapsed) * 100) : 0;
              return (
                <Card key={m.key} className="border border-border">
                  <CardContent className="space-y-4 py-5">
                    <div className="flex items-baseline justify-between">
                      <h2 className="text-lg font-bold">{m.label}</h2>
                      <span className="text-xs text-muted-foreground">{m.daysElapsed} days tracked</span>
                    </div>

                    <div className="space-y-2">
                      <div className="flex justify-between text-sm">
                        <span className="font-medium">Completed Days</span>
                        <span className="font-semibold">
                          {m.completedDays} / {m.daysElapsed} · {rate}%
                        </span>
                      </div>
                      <Progress value={rate} className="h-2" />
                    </div>

                    <dl className="grid grid-cols-2 gap-3">
                      {data.config.goals.map((g) => (
                        <div key={g.id} className="rounded-xl border border-border px-3 py-2">
                          <dt className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                            <GoalIcon icon={g.icon} className="h-3.5 w-3.5" />
                            {g.name}
                          </dt>
                          <dd className="text-sm font-semibold">
                            {m.goalDays[g.id]} / {m.daysElapsed} days
                          </dd>
                        </div>
                      ))}
                      {savingsGoal && (
                        <div className="rounded-xl border border-border px-3 py-2">
                          <dt className="text-[11px] text-muted-foreground">💰 Savings</dt>
                          <dd className="text-sm font-semibold">{formatCurrency(m.savings)}</dd>
                        </div>
                      )}
                    </dl>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </MobileShell>
  );
}
