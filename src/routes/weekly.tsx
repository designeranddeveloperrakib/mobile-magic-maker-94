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
  getSavingsGoal,
} from "@/lib/storage";

export const Route = createFileRoute("/weekly")({
  head: () => ({
    meta: [
      { title: "Weekly Progress — Challenge 365" },
      {
        name: "description",
        content: "Week-by-week summary of completed days, missed days, goal performance and streaks.",
      },
      { property: "og:title", content: "Weekly Progress — Challenge 365" },
      { property: "og:description", content: "Weekly progress summaries for your 365-day challenge." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: WeeklyPage,
});

type WeekSummary = {
  week: number;
  daysElapsed: number;
  completedDays: number;
  missedDays: number;
  savings: number;
  goalDays: Record<string, number>;
};

function WeeklyPage() {
  const { data, hydrated } = useChallengeData();
  const todayKey = toDateKey(new Date());
  const streaks = getStreaks(data, todayKey);
  const savingsGoal = getSavingsGoal(data.config);

  const weeks = useMemo<WeekSummary[]>(() => {
    const list: WeekSummary[] = [];
    const totalWeeks = Math.ceil(365 / 7);
    for (let w = 0; w < totalWeeks; w++) {
      const summary: WeekSummary = {
        week: w + 1,
        daysElapsed: 0,
        completedDays: 0,
        missedDays: 0,
        savings: 0,
        goalDays: Object.fromEntries(data.config.goals.map((g) => [g.id, 0])),
      };
      for (let d = 0; d < 7; d++) {
        const dayNumber = w * 7 + d + 1;
        if (dayNumber > 365) break;
        const date = dateForDayNumber(data.config.startDate, dayNumber);
        if (date > todayKey) break;
        const record = getDayRecord(data, date);
        const status = getGoalStatus(record, data.config);
        summary.daysElapsed += 1;
        if (isDayCompleted(record, data.config)) summary.completedDays += 1;
        else summary.missedDays += 1;
        if (savingsGoal) summary.savings += getGoalEntry(record, savingsGoal.id).value ?? 0;
        for (const g of data.config.goals) if (status[g.id]) summary.goalDays[g.id] += 1;
      }
      if (summary.daysElapsed > 0) list.push(summary);
    }
    return list.reverse();
  }, [data, todayKey, savingsGoal]);

  if (!hydrated) {
    return (
      <MobileShell>
        <div className="flex h-64 items-center justify-center text-sm text-muted-foreground">Loading…</div>
      </MobileShell>
    );
  }

  const totalCompleted = weeks.reduce((s, w) => s + w.completedDays, 0);
  const totalMissed = weeks.reduce((s, w) => s + w.missedDays, 0);
  const overall = Math.round((totalCompleted / 365) * 100);

  const shareLines = [
    { label: "Completed days", value: `${totalCompleted}`, accent: true },
    { label: "Missed days", value: `${totalMissed}` },
    { label: "Overall progress", value: `${overall}%` },
    { label: "Current streak", value: `${streaks.current} days` },
  ];

  return (
    <MobileShell>
      <div className="space-y-5">
        <header className="flex items-start justify-between gap-2">
          <div className="space-y-1">
            <h1 className="text-2xl font-bold tracking-tight">Weekly Progress</h1>
            <p className="text-sm text-muted-foreground">Your progress week by week.</p>
          </div>
          <ShareButton title="Weekly Progress" lines={shareLines} label="Share" />
        </header>

        <Card className="border border-border">
          <CardContent className="grid grid-cols-2 gap-3 py-5">
            <Stat label="Completed Days" value={`${totalCompleted}`} className="text-emerald-500" />
            <Stat label="Missed Days" value={`${totalMissed}`} className="text-red-500" />
            <Stat label="Overall Progress" value={`${overall}%`} />
            <Stat label="Current Streak" value={`🔥 ${streaks.current}`} />
          </CardContent>
        </Card>

        {weeks.length === 0 ? (
          <p className="py-10 text-center text-sm text-muted-foreground">
            Your weekly summaries appear once the challenge starts.
          </p>
        ) : (
          <div className="space-y-4">
            {weeks.map((w) => {
              const rate = w.daysElapsed ? Math.round((w.completedDays / w.daysElapsed) * 100) : 0;
              return (
                <Card key={w.week} className="border border-border">
                  <CardContent className="space-y-4 py-5">
                    <div className="flex items-baseline justify-between">
                      <h2 className="text-lg font-bold">Week {w.week}</h2>
                      <span className="text-xs text-muted-foreground">{w.daysElapsed} days tracked</span>
                    </div>

                    <div className="space-y-2">
                      <div className="flex justify-between text-sm">
                        <span className="font-medium">Completed Days</span>
                        <span className="font-semibold">
                          {w.completedDays} / {w.daysElapsed} · {rate}%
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
                            {w.goalDays[g.id]} / {w.daysElapsed} days
                          </dd>
                        </div>
                      ))}
                      {savingsGoal && (
                        <div className="rounded-xl border border-border px-3 py-2">
                          <dt className="text-[11px] text-muted-foreground">💰 Savings</dt>
                          <dd className="text-sm font-semibold">{formatCurrency(w.savings)}</dd>
                        </div>
                      )}
                    </dl>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}

        <Link
          to="/monthly"
          className="block rounded-full border border-border px-3 py-2 text-center text-xs font-medium text-muted-foreground hover:text-foreground"
        >
          View Monthly Report
        </Link>
      </div>
    </MobileShell>
  );
}

function Stat({
  label,
  value,
  className,
}: {
  label: string;
  value: string;
  className?: string;
}) {
  return (
    <div>
      <p className={`text-xl font-bold ${className ?? ""}`}>{value}</p>
      <p className="text-[11px] text-muted-foreground">{label}</p>
    </div>
  );
}
