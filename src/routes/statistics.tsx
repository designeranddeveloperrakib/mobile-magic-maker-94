import { createFileRoute, Link } from "@tanstack/react-router";
import { MobileShell } from "@/components/mobile-shell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { ShareButton } from "@/components/share-button";
import { GoalIcon } from "@/components/goal-icon";
import {
  formatCurrency,
  toDateKey,
  dayNumberForDate,
  getStreaks,
  useChallengeData,
} from "@/lib/storage";
import { getChallengeTotals } from "@/lib/achievements";
import { CalendarRange, BarChart3 } from "lucide-react";

export const Route = createFileRoute("/statistics")({
  head: () => ({
    meta: [
      { title: "Statistics — Challenge 365" },
      {
        name: "description",
        content: "Completed days, streaks, overall progress and per-goal statistics for your 365-day challenge.",
      },
      { property: "og:title", content: "Statistics — Challenge 365" },
      { property: "og:description", content: "Full analytics for your 365-day discipline challenge." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Statistics,
});

function Statistics() {
  const { data, hydrated } = useChallengeData();
  const todayKey = toDateKey(new Date());

  if (!hydrated) {
    return (
      <MobileShell>
        <div className="flex h-64 items-center justify-center text-sm text-muted-foreground">Loading…</div>
      </MobileShell>
    );
  }

  const totals = getChallengeTotals(data, todayKey);
  const rawDay = dayNumberForDate(data.config.startDate, todayKey);
  const currentDay = Math.min(365, Math.max(1, rawDay));
  const elapsedDays = Math.min(365, Math.max(0, rawDay));
  const remainingDays = Math.max(0, 365 - elapsedDays);
  const streaks = getStreaks(data, todayKey);
  const divisor = Math.max(1, elapsedDays);
  const overallProgress = (totals.completedDays / 365) * 100;

  const shareLines = [
    { label: "Completed days", value: `${totals.completedDays} / 365`, accent: true },
    { label: "Remaining", value: `${remainingDays}` },
    { label: "Overall progress", value: `${overallProgress.toFixed(0)}%` },
    { label: "Current streak", value: `${streaks.current} days` },
    { label: "Longest streak", value: `${streaks.longest} days` },
  ];

  return (
    <MobileShell>
      <div className="space-y-4">
        <header className="flex items-start justify-between gap-2">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Statistics</h1>
            <p className="text-sm text-muted-foreground">Day {String(currentDay).padStart(3, "0")} of 365</p>
          </div>
          <ShareButton title="Statistics" lines={shareLines} label="Share" />
        </header>

        <div className="grid grid-cols-2 gap-3">
          <Button asChild variant="outline" size="sm">
            <Link to="/weekly">
              <BarChart3 className="mr-2 h-4 w-4" /> Weekly
            </Link>
          </Button>
          <Button asChild variant="outline" size="sm">
            <Link to="/monthly">
              <CalendarRange className="mr-2 h-4 w-4" /> Monthly
            </Link>
          </Button>
        </div>

        <Card className="border-border">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-base">
              <BarChart3 className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
              General
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <Stat label="Completed Days" value={`${totals.completedDays}`} />
              <Stat label="Remaining Days" value={`${remainingDays}`} />
              <Stat label="Current Streak" value={`🔥 ${streaks.current}`} />
              <Stat label="Longest Streak" value={`🏆 ${streaks.longest}`} />
            </div>
            <div className="space-y-1.5">
              <div className="flex items-baseline justify-between text-sm">
                <span className="font-medium">Overall Challenge Progress</span>
                <span className="tabular-nums text-muted-foreground">{overallProgress.toFixed(1)}%</span>
              </div>
              <Progress value={overallProgress} className="h-2" />
            </div>
          </CardContent>
        </Card>

        {totals.goals.map((g) => {
          const avg = divisor ? g.total / divisor : 0;
          const consistency = divisor ? Math.round((g.daysCompleted / divisor) * 100) : 0;
          return (
            <Card key={g.id} className="border-border">
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2 text-base">
                  <GoalIcon icon={g.icon} className="h-4 w-4 text-muted-foreground" />
                  {g.name}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 gap-3">
                  <Stat label="Days Completed" value={`${g.daysCompleted}`} />
                  <Stat label="Consistency" value={`${consistency}%`} />
                  <Stat label="Total" value={g.icon === "piggybank" ? formatCurrency(g.total) : `${g.total}`} />
                  <Stat label="Average / Day" value={g.icon === "piggybank" ? formatCurrency(Math.round(avg)) : `${avg.toFixed(1)}`} />
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </MobileShell>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-border bg-muted/40 p-3">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="text-lg font-semibold tabular-nums">{value}</p>
    </div>
  );
}
