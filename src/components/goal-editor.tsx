import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Card, CardContent } from "@/components/ui/card";
import { GoalIcon } from "@/components/goal-icon";
import { GOAL_ICON_KEYS, type GoalDef } from "@/lib/goals";
import { cn } from "@/lib/utils";

/** Editor for the four customizable goals (ARD Section 15). Always 4 goals. */
export function GoalEditor({
  goals,
  onChange,
}: {
  goals: GoalDef[];
  onChange: (goals: GoalDef[]) => void;
}) {
  const update = (id: string, patch: Partial<GoalDef>) =>
    onChange(goals.map((g) => (g.id === id ? { ...g, ...patch } : g)));

  const setSavings = (id: string) =>
    onChange(goals.map((g) => ({ ...g, savings: g.id === id })));

  return (
    <div className="space-y-3">
      {goals.map((goal, index) => (
        <Card key={goal.id} className="border border-border">
          <CardContent className="space-y-3 p-4">
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Goal {index + 1}
            </p>

            <div className="flex items-center gap-2">
              <Popover>
                <PopoverTrigger asChild>
                  <button
                    type="button"
                    aria-label="Choose icon"
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-border bg-muted text-muted-foreground hover:bg-accent"
                  >
                    <GoalIcon icon={goal.icon} className="h-5 w-5" />
                  </button>
                </PopoverTrigger>
                <PopoverContent className="w-64">
                  <div className="grid grid-cols-6 gap-1.5">
                    {GOAL_ICON_KEYS.map((k) => (
                      <button
                        key={k}
                        type="button"
                        onClick={() => update(goal.id, { icon: k })}
                        className={cn(
                          "flex h-9 w-9 items-center justify-center rounded-md border hover:bg-accent",
                          goal.icon === k ? "border-primary bg-primary/10 text-primary" : "border-border text-muted-foreground",
                        )}
                      >
                        <GoalIcon icon={k} className="h-4 w-4" />
                      </button>
                    ))}
                  </div>
                </PopoverContent>
              </Popover>
              <Input
                value={goal.name}
                onChange={(e) => update(goal.id, { name: e.target.value })}
                placeholder="Goal name"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor={`type-${goal.id}`} className="text-xs">Type</Label>
                <Select
                  value={goal.type}
                  onValueChange={(v) => update(goal.id, { type: v as GoalDef["type"] })}
                >
                  <SelectTrigger id={`type-${goal.id}`}>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="counter">Track a number</SelectItem>
                    <SelectItem value="check">Daily checkmark</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor={`target-${goal.id}`} className="text-xs">Daily Target</Label>
                <Input
                  id={`target-${goal.id}`}
                  type="number"
                  min={1}
                  disabled={goal.type === "check"}
                  value={goal.target}
                  onChange={(e) => update(goal.id, { target: Math.max(1, Number(e.target.value) || 1) })}
                />
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Switch
                id={`savings-${goal.id}`}
                checked={!!goal.savings}
                onCheckedChange={(c) => (c ? setSavings(goal.id) : update(goal.id, { savings: false }))}
              />
              <Label htmlFor={`savings-${goal.id}`} className="text-sm font-normal">
                This is my savings goal
              </Label>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
