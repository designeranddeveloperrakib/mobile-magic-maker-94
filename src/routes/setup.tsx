import { createFileRoute, Navigate, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useChallengeData } from "@/lib/storage";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { GoalIcon } from "@/components/goal-icon";
import { Target, Calendar } from "lucide-react";

export const Route = createFileRoute("/setup")({
  component: Setup,
});

function Setup() {
  const { data, update, hydrated } = useChallengeData();
  const [name, setName] = useState(data.profile.name ?? "");
  const [startDate, setStartDate] = useState(data.config.startDate);
  const [synced, setSynced] = useState(false);

  useEffect(() => {
    if (!hydrated || synced) return;
    setName(data.profile.name ?? "");
    setStartDate(data.config.startDate);
    setSynced(true);
  }, [hydrated, synced, data.profile.name, data.config.startDate]);

  if (hydrated && data.onboardingCompleted) {
    return <Navigate to="/" replace />;
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    update((prev) => ({
      ...prev,
      onboardingCompleted: true,
      profile: { ...prev.profile, name: name.trim() || "Challenger" },
      config: { ...prev.config, startDate },
    }));
  };

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-md flex-col justify-center bg-background px-6 py-8 text-foreground">
      <div className="mb-6 text-center">
        <div className="mb-3 flex justify-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <Target className="h-7 w-7" />
          </div>
        </div>
        <h1 className="text-2xl font-bold tracking-tight">Challenge 365</h1>
        <p className="mt-1 text-sm text-muted-foreground">Set up your profile to begin your 365-day journey.</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        <Card className="border border-border">
          <CardHeader>
            <CardTitle className="text-base">Your Profile</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name">Your name</Label>
              <Input
                id="name"
                required
                autoFocus
                placeholder="e.g. Shimanto"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="startDate" className="flex items-center gap-2">
                <Calendar className="h-4 w-4" /> Challenge Start Date
              </Label>
              <Input
                id="startDate"
                type="date"
                required
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </div>
          </CardContent>
        </Card>

        <Card className="border border-border">
          <CardHeader>
            <CardTitle className="text-base">Your Four Goals</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {data.config.goals.map((goal) => (
              <div key={goal.id} className="flex items-center gap-3 text-sm">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-muted text-muted-foreground">
                  <GoalIcon icon={goal.icon} className="h-4 w-4" />
                </span>
                <span className="flex-1 font-medium">{goal.name}</span>
                <span className="text-muted-foreground">
                  {goal.type === "check" ? "Daily" : goal.savings ? `৳${goal.target}/day` : `${goal.target}/day`}
                </span>
              </div>
            ))}
            <p className="text-xs text-muted-foreground">
              You can fully customize these goals — name, icon and target — later in{" "}
              <Link to="/settings" className="font-medium text-primary hover:underline">
                Settings
              </Link>
              .
            </p>
          </CardContent>
        </Card>

        <Button type="submit" className="w-full">
          Start Challenge
        </Button>
      </form>
    </div>
  );
}
