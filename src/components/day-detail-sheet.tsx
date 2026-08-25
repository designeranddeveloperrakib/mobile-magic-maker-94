import { useEffect, useState } from "react";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { GoalCard } from "@/components/goal-card";
import {
  useChallengeData,
  getDayRecord,
  getGoalStatus,
  getGoalEntry,
  getDayProgress,
  dayNumberForDate,
  formatDateLabel,
  type DayRecord,
} from "@/lib/storage";

type Props = {
  date: string | null;
  onOpenChange: (open: boolean) => void;
};

export function DayDetailSheet({ date, onOpenChange }: Props) {
  const { data, updateDay } = useChallengeData();
  const [draft, setDraft] = useState<DayRecord | null>(null);

  useEffect(() => {
    setDraft(date ? getDayRecord(data, date) : null);
    // Only reset when the selected day changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [date]);

  const record = draft ?? (date ? getDayRecord(data, date) : null);
  if (!date || !record) {
    return <Sheet open={false} onOpenChange={onOpenChange} />;
  }

  const status = getGoalStatus(record, data.config);
  const progress = getDayProgress(record, data.config);
  const dayNumber = dayNumberForDate(data.config.startDate, date);

  const patch = (goalId: string, value: number) => {
    const next: DayRecord = {
      ...record,
      goals: { ...record.goals, [goalId]: { value } },
    };
    setDraft(next);
    updateDay(date, () => next);
  };

  return (
    <Sheet open onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className="max-h-[90vh] overflow-y-auto rounded-t-2xl">
        <SheetHeader className="text-left">
          <SheetTitle>Day {String(Math.max(dayNumber, 0)).padStart(3, "0")}</SheetTitle>
          <p className="text-sm text-muted-foreground">{formatDateLabel(date)}</p>
        </SheetHeader>

        <div className="space-y-5 px-4 pb-6">
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="font-medium">Day Progress</span>
              <span className="font-semibold">{progress}%</span>
            </div>
            <Progress value={progress} className="h-2.5" />
            {progress === 100 && (
              <p className="text-center text-sm font-semibold text-emerald-500">🎉 DAY COMPLETED!</p>
            )}
          </div>

          {data.config.goals.map((goal) => (
            <GoalCard
              key={goal.id}
              goal={goal}
              entry={getGoalEntry(record, goal.id)}
              onChange={(entry) => patch(goal.id, entry.value)}
            />
          ))}

          <Button variant="secondary" className="w-full" onClick={() => onOpenChange(false)}>
            Done
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
