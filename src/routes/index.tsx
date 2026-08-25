import { createFileRoute, Navigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { MobileShell } from "@/components/mobile-shell";
import { GoalCard } from "@/components/goal-card";
import { ShareButton } from "@/components/share-button";
import {
  useChallengeData,
  formatDateLabel,
  toDateKey,
  getDayRecord,
  getGoalEntry,
  getStreaks,
  getDayProgress,
} from "@/lib/storage";
import { CircularProgress } from "@/components/circular-progress";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Link } from "@tanstack/react-router";
import { Flame, Trophy, Quote } from "lucide-react";

export const Route = createFileRoute("/")({
  component: Home,
});

const QUOTES = [
  "Don't break the chain.",
  "One day at a time.",
  "Discipline today. Freedom tomorrow.",
  "Your future self is watching.",
  "Keep going.",
  "Small steps lead to big results.",
  "Consistency beats intensity.",
  "You are building a better version of yourself.",
  "Show up, even when you don't feel like it.",
  "The journey of 365 days begins with a single day.",
  "Make today count.",
  "Progress, not perfection.",
  "Every completed day is a win.",
  "Stay hard. Stay focused.",
  "Your discipline is your freedom.",
];

function Home() {
  const { data, update, updateDay, hydrated } = useChallengeData();

  const today = toDateKey(new Date());
  const todayRecord = getDayRecord(data, today);
  const streaks = getStreaks(data, today);

  useEffect(() => {
    if (!hydrated) return;
    if (streaks.longest > (data.longestStreak ?? 0)) {
      update((prev) => ({ ...prev, longestStreak: streaks.longest }));
    }
  }, [hydrated, streaks.longest, data.longestStreak]);

  if (!hydrated) {
    return (
      <MobileShell>
        <div className="flex h-64 items-center justify-center text-sm text-muted-foreground">Loading…</div>
      </MobileShell>
    );
  }

  if (!data.onboardingCompleted) {
    return <Navigate to="/setup" replace />;
  }

  const todayProgress = getDayProgress(todayRecord, data.config);

  const startDate = new Date(data.config.startDate + "T00:00:00");
  const diffDays = Math.floor((new Date(today + "T00:00:00").getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24)) + 1;
  const currentDay = Math.max(1, Math.min(365, diffDays));
  const daysRemaining = Math.max(0, 365 - currentDay + 1);
  const quote = QUOTES[(currentDay - 1) % QUOTES.length];

  const shareLines = [
    { label: "Day", value: `${currentDay} / 365`, accent: true },
    { label: "Today", value: `${Math.round(todayProgress)}%` },
    { label: "Current streak", value: `${streaks.current} days` },
  ];

  return (
    <MobileShell>
      <div className="space-y-6">
        <header className="flex items-start justify-between gap-2">
          <div className="space-y-1">
            <h1 className="text-2xl font-bold tracking-tight">Challenge 365</h1>
            <p className="text-sm text-muted-foreground">{formatDateLabel(today)}</p>
          </div>
          <ShareButton title={`Day ${currentDay} Progress`} lines={shareLines} label="Share" />
        </header>

        <Card className="border border-border bg-gradient-to-br from-card to-muted/30">
          <CardContent className="flex flex-col items-center gap-4 py-6">
            <div className="text-center">
              <p className="text-sm font-medium text-muted-foreground">Day {String(currentDay).padStart(3, "0")} / 365</p>
              <p className="text-xs text-muted-foreground">{daysRemaining} days remaining</p>
            </div>
            <CircularProgress value={todayProgress} size={160} strokeWidth={12} />
            <div className="w-full space-y-2">
              <div className="flex justify-between text-sm">
                <span className="font-medium">Today&apos;s Progress</span>
                <span className="font-semibold">{Math.round(todayProgress)}%</span>
              </div>
              <Progress value={todayProgress} className="h-3" />
            </div>
            {todayProgress === 100 && (
              <p className="w-full rounded-lg bg-primary/10 p-3 text-center text-sm font-semibold text-primary">
                🎉 DAY COMPLETED!
              </p>
            )}
          </CardContent>
        </Card>

        <div className="grid grid-cols-2 gap-3">
          <Card className="border border-border">
            <CardContent className="flex items-center gap-3 p-4">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-orange-500/15 text-orange-500">
                <Flame className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <p className="text-xl font-bold leading-tight">{streaks.current}</p>
                <p className="truncate text-xs text-muted-foreground">Current streak</p>
              </div>
            </CardContent>
          </Card>
          <Card className="border border-border">
            <CardContent className="flex items-center gap-3 p-4">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-amber-400/15 text-amber-500">
                <Trophy className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <p className="text-xl font-bold leading-tight">{streaks.longest}</p>
                <p className="truncate text-xs text-muted-foreground">Longest streak</p>
              </div>
            </CardContent>
          </Card>
        </div>

        <section className="grid gap-3">
          {data.config.goals.map((goal) => (
            <GoalCard
              key={goal.id}
              goal={goal}
              entry={getGoalEntry(todayRecord, goal.id)}
              onChange={(entry) => updateDay(today, (prev) => ({ ...prev, goals: { ...prev.goals, [goal.id]: entry } }))}
            >
              {goal.savings && (
                <Link
                  to="/savings"
                  className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                >
                  View savings tracker →
                </Link>
              )}
            </GoalCard>
          ))}
        </section>

        <Card className="border border-border bg-muted/30">
          <CardContent className="flex items-start gap-3 p-4">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
              <Quote className="h-4 w-4" />
            </div>
            <div className="space-y-1">
              <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Daily Motivation</p>
              <p className="text-base font-medium leading-snug text-foreground">&ldquo;{quote}&rdquo;</p>
            </div>
          </CardContent>
        </Card>
      </div>
    </MobileShell>
  );
}
