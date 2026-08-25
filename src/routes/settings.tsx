import { useRef } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { MobileShell } from "@/components/mobile-shell";
import { GoalEditor } from "@/components/goal-editor";
import { useTheme } from "@/lib/theme";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Moon, Sun, Monitor, Download, Upload, Trash2, Bell, UserRound, Calendar, Target } from "lucide-react";
import {
  backupFileName,
  exportBackup,
  importBackup,
  resetChallengeData,
  useChallengeData,
  toDateKey,
  dayNumberForDate,
  getStreaks,
  isDayCompleted,
  getDayRecord,
} from "@/lib/storage";
import {
  requestNotificationPermission,
  useNotificationPermission,
} from "@/lib/notifications";
import type { GoalDef } from "@/lib/goals";

export const Route = createFileRoute("/settings")({
  component: Settings,
});

function Settings() {
  const { theme, setTheme } = useTheme();
  const navigate = useNavigate();
  const fileRef = useRef<HTMLInputElement>(null);
  const avatarRef = useRef<HTMLInputElement>(null);
  const { data, update } = useChallengeData();
  const { permission, setPermission } = useNotificationPermission();
  const settings = data.settings;

  const todayKey = toDateKey(new Date());
  const currentDay = Math.min(365, Math.max(1, dayNumberForDate(data.config.startDate, todayKey)));
  const streaks = getStreaks(data, todayKey);
  const completedDays = Object.keys(data.records).filter((d) =>
    isDayCompleted(getDayRecord(data, d), data.config),
  ).length;
  const overall = Math.round((completedDays / 365) * 100);

  async function handleToggleNotifications(checked: boolean) {
    if (!checked) {
      update((prev) => ({ ...prev, settings: { ...prev.settings, notificationsEnabled: false } }));
      return;
    }
    const result = await requestNotificationPermission();
    setPermission(result);
    if (result === "unsupported") {
      toast.error("Notifications aren't supported on this device");
      return;
    }
    update((prev) => ({ ...prev, settings: { ...prev.settings, notificationsEnabled: true } }));
    if (result === "granted") toast.success("Daily reminders enabled");
    else toast.error("Allow notifications in your browser to receive reminders");
  }

  function handleTestNotification() {
    if (permission !== "granted") {
      toast.error("Notification permission is not granted");
      return;
    }
    new Notification("Challenge 365", { body: "Reminders are working. Keep going!" });
    toast.success("Test reminder sent");
  }

  function handleExport() {
    try {
      const blob = new Blob([exportBackup()], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = backupFileName();
      a.click();
      URL.revokeObjectURL(url);
      toast.success("Backup exported");
    } catch {
      toast.error("Could not export backup");
    }
  }

  async function handleImport(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    const text = await file.text();
    if (importBackup(text)) {
      toast.success("Backup restored");
    } else {
      toast.error("Invalid backup file");
    }
  }

  function handleAvatar(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      update((prev) => ({ ...prev, profile: { ...prev.profile, avatarUrl: String(reader.result) } }));
    };
    reader.readAsDataURL(file);
  }

  return (
    <MobileShell>
      <div className="space-y-6">
        <h1 className="text-2xl font-bold tracking-tight">Settings</h1>

        {/* Profile (Section 16) */}
        <Card className="border border-border">
          <CardHeader>
            <CardTitle className="text-base">Profile</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => avatarRef.current?.click()}
                className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary/10 text-primary"
              >
                {data.profile.avatarUrl ? (
                  // eslint-disable-next-line jsx-a11y/img-redundant-alt
                  <img src={data.profile.avatarUrl} alt="Profile" className="h-full w-full object-cover" />
                ) : (
                  <UserRound className="h-6 w-6" />
                )}
              </button>
              <div className="flex-1">
                <p className="truncate text-sm font-semibold">{data.profile.name}</p>
                <p className="text-xs text-muted-foreground">Tap the avatar to change it</p>
              </div>
              <input ref={avatarRef} type="file" accept="image/*" className="hidden" onChange={handleAvatar} />
            </div>

            <div className="space-y-2">
              <Label htmlFor="profileName">Display name</Label>
              <Input
                id="profileName"
                value={data.profile.name}
                onChange={(e) => update((prev) => ({ ...prev, profile: { ...prev.profile, name: e.target.value } }))}
                placeholder="Your name"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="startDate" className="flex items-center gap-2">
                <Calendar className="h-4 w-4" /> Challenge Start Date
              </Label>
              <Input
                id="startDate"
                type="date"
                value={data.config.startDate}
                onChange={(e) => update((prev) => ({ ...prev, config: { ...prev.config, startDate: e.target.value } }))}
              />
            </div>

            <div className="grid grid-cols-3 gap-3 border-t border-border pt-3 text-center">
              <div>
                <p className="text-lg font-bold">{currentDay}</p>
                <p className="text-[11px] text-muted-foreground">Current day</p>
              </div>
              <div>
                <p className="text-lg font-bold">🔥 {streaks.current}</p>
                <p className="text-[11px] text-muted-foreground">Streak</p>
              </div>
              <div>
                <p className="text-lg font-bold">{overall}%</p>
                <p className="text-[11px] text-muted-foreground">Progress</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Goals (Section 15) */}
        <Card className="border border-border">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Target className="h-4 w-4" /> Edit Your 4 Goals
            </CardTitle>
          </CardHeader>
          <CardContent>
            <GoalEditor
              goals={data.config.goals}
              onChange={(goals: GoalDef[]) =>
                update((prev) => ({
                  ...prev,
                  config: { ...prev.config, goals },
                  settings: {
                    ...prev.settings,
                    reminderTimes: Object.fromEntries(goals.map((g) => [g.id, prev.settings.reminderTimes[g.id] ?? "09:00"])),
                    reminderEnabled: Object.fromEntries(goals.map((g) => [g.id, prev.settings.reminderEnabled[g.id] ?? true])),
                  },
                }))
              }
            />
          </CardContent>
        </Card>

        {/* Theme (Section 20) */}
        <Card className="border border-border">
          <CardHeader>
            <CardTitle className="text-base">Appearance</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="theme">Theme</Label>
              <Select value={theme} onValueChange={(value) => setTheme(value as "light" | "dark" | "system")}>
                <SelectTrigger id="theme" className="w-full">
                  <SelectValue placeholder="Select theme" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="light">
                    <span className="flex items-center gap-2"><Sun className="h-4 w-4" /> Light</span>
                  </SelectItem>
                  <SelectItem value="dark">
                    <span className="flex items-center gap-2"><Moon className="h-4 w-4" /> Dark</span>
                  </SelectItem>
                  <SelectItem value="system">
                    <span className="flex items-center gap-2"><Monitor className="h-4 w-4" /> System</span>
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* Notifications (Section 22) */}
        <Card className="border border-border">
          <CardHeader>
            <CardTitle className="text-base">Daily Reminders</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div className="space-y-0.5">
                <Label htmlFor="notifications">Enable reminders</Label>
                <p className="text-xs text-muted-foreground">
                  {permission === "unsupported"
                    ? "Notifications aren't supported on this device."
                    : "Reminders fire while the app is open, once per goal per day."}
                </p>
              </div>
              <Switch
                id="notifications"
                disabled={permission === "unsupported"}
                checked={settings.notificationsEnabled}
                onCheckedChange={handleToggleNotifications}
              />
            </div>

            {settings.notificationsEnabled && permission === "denied" && (
              <p className="rounded-md bg-destructive/10 p-3 text-xs text-destructive">
                Notifications are blocked in your browser settings. Allow them for this site to receive reminders.
              </p>
            )}

            {settings.notificationsEnabled && (
              <div className="space-y-3 border-t border-border pt-4">
                {data.config.goals.map((goal) => (
                  <div key={goal.id} className="flex items-center justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-2">
                      <Switch
                        id={`reminder-${goal.id}`}
                        checked={settings.reminderEnabled[goal.id] ?? true}
                        onCheckedChange={(checked) =>
                          update((prev) => ({
                            ...prev,
                            settings: {
                              ...prev.settings,
                              reminderEnabled: { ...prev.settings.reminderEnabled, [goal.id]: checked },
                            },
                          }))
                        }
                      />
                      <Label htmlFor={`reminder-${goal.id}`} className="truncate text-sm font-normal">
                        {goal.name}
                      </Label>
                    </div>
                    <Input
                      type="time"
                      aria-label={`${goal.name} reminder time`}
                      value={settings.reminderTimes[goal.id] ?? "09:00"}
                      disabled={!(settings.reminderEnabled[goal.id] ?? true)}
                      onChange={(e) =>
                        update((prev) => ({
                          ...prev,
                          settings: {
                            ...prev.settings,
                            reminderTimes: { ...prev.settings.reminderTimes, [goal.id]: e.target.value },
                          },
                        }))
                      }
                      className="h-9 w-32"
                    />
                  </div>
                ))}
                <Button variant="outline" size="sm" className="w-full" onClick={handleTestNotification}>
                  <Bell className="mr-2 h-4 w-4" /> Send a test reminder
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Backup / restore / reset (Section 18) */}
        <Card className="border border-border">
          <CardHeader>
            <CardTitle className="text-base">Data</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-sm text-muted-foreground">
              Your backup contains your goals, challenge date, daily records, streaks, achievements, savings and settings.
            </p>
            <div className="grid grid-cols-2 gap-3">
              <Button variant="outline" className="w-full" onClick={handleExport}>
                <Download className="mr-2 h-4 w-4" /> Export
              </Button>
              <Button variant="outline" className="w-full" onClick={() => fileRef.current?.click()}>
                <Upload className="mr-2 h-4 w-4" /> Import
              </Button>
            </div>
            <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={handleImport} />

            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="destructive" className="w-full">
                  <Trash2 className="mr-2 h-4 w-4" /> Reset Challenge
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Reset everything?</AlertDialogTitle>
                  <AlertDialogDescription>
                    This permanently deletes all Challenge 365 data on this device — day records, streaks,
                    achievements and settings. Export a backup first if you want to keep it.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction
                    onClick={() => {
                      resetChallengeData();
                      toast.success("Challenge reset");
                      navigate({ to: "/setup" });
                    }}
                  >
                    Delete all data
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </CardContent>
        </Card>
      </div>
    </MobileShell>
  );
}
