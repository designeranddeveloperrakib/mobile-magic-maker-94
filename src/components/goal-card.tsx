import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { GoalIcon } from "@/components/goal-icon";
import { cn } from "@/lib/utils";
import { type GoalDef } from "@/lib/goals";
import { type GoalEntry, isGoalDone, getGoalProgress, formatGoalSummary } from "@/lib/storage";

/**
 * A single goal's card with its icon, name, target, progress, status and
 * action/input. Used on the home dashboard and in the day-detail sheet.
 */
export function GoalCard({
  goal,
  entry,
  onChange,
  children,
}: {
  goal: GoalDef;
  entry: GoalEntry;
  onChange: (entry: GoalEntry) => void;
  children?: React.ReactNode;
}) {
  const done = isGoalDone(goal, entry);
  const progress = getGoalProgress(goal, entry);
  const value = entry.value ?? 0;

  return (
    <Card className="border border-border overflow-hidden">
      <CardContent className="p-4">
        <div className="flex items-start gap-3">
          <div
            className={cn(
              "flex h-11 w-11 shrink-0 items-center justify-center rounded-full",
              done ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
            )}
          >
            <GoalIcon icon={goal.icon} className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="font-semibold">{goal.name}</h3>
                <p className="text-sm text-muted-foreground">{formatGoalSummary(goal, entry)}</p>
              </div>
              {done && <span className="text-lg font-bold text-primary">✓</span>}
            </div>
            <Progress value={progress} className="h-2" />

            {goal.type === "check" ? (
              <div className="flex items-center gap-2">
                <Checkbox
                  id={`goal-${goal.id}`}
                  checked={done}
                  onCheckedChange={(checked) => onChange({ value: checked ? 1 : 0 })}
                />
                <Label htmlFor={`goal-${goal.id}`} className="cursor-pointer text-sm font-normal leading-none">
                  Mark as completed today.
                </Label>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                {goal.savings && <span className="text-sm text-muted-foreground">৳</span>}
                <Input
                  type="number"
                  min={0}
                  inputMode="numeric"
                  placeholder={goal.savings ? "Amount" : "Value"}
                  value={value || ""}
                  onChange={(e) => onChange({ value: Math.max(0, Number(e.target.value) || 0) })}
                  className="h-9 w-32"
                />
                {!goal.savings && <span className="text-sm text-muted-foreground">/ {goal.target}</span>}
              </div>
            )}

            {children}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
