import {
  Dumbbell,
  Languages,
  Briefcase,
  PiggyBank,
  BookOpen,
  Code,
  Heart,
  Brain,
  PenLine,
  Footprints,
  Droplet,
  Utensils,
  Moon,
  Target,
  Music,
  Coffee,
  Bike,
  Timer,
  Smile,
  Sun,
  Star,
  type LucideIcon,
} from "lucide-react";

/** How a goal's progress is tracked each day. */
export type GoalType = "counter" | "check";

/** A single editable goal definition (always exactly 4 in the challenge). */
export type GoalDef = {
  id: string;
  name: string;
  icon: string; // key into GOAL_ICONS
  target: number; // daily target (ignored for "check" goals)
  type: GoalType;
  /** Marks this goal as the savings goal whose daily amounts feed the Savings tracker. */
  savings?: boolean;
};

/** Icon registry — the user picks from these when customizing a goal. */
export const GOAL_ICONS: Record<string, LucideIcon> = {
  dumbbell: Dumbbell,
  languages: Languages,
  briefcase: Briefcase,
  piggybank: PiggyBank,
  book: BookOpen,
  code: Code,
  heart: Heart,
  brain: Brain,
  pen: PenLine,
  footprints: Footprints,
  droplet: Droplet,
  utensils: Utensils,
  moon: Moon,
  target: Target,
  music: Music,
  coffee: Coffee,
  bike: Bike,
  timer: Timer,
  smile: Smile,
  sun: Sun,
  star: Star,
};

export const GOAL_ICON_KEYS = Object.keys(GOAL_ICONS);

export function getGoalIcon(key: string): LucideIcon {
  return GOAL_ICONS[key] ?? Target;
}

export function makeGoalId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return `g_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}

/** The four default goals (Section 2 of the ARD). */
export const DEFAULT_GOALS: GoalDef[] = [
  { id: "exercise", name: "Exercise", icon: "dumbbell", target: 60, type: "counter" },
  { id: "german", name: "German Learning", icon: "languages", target: 3, type: "counter" },
  { id: "business", name: "Business", icon: "briefcase", target: 1, type: "check" },
  { id: "savings", name: "Savings", icon: "piggybank", target: 300, type: "counter", savings: true },
];

/** Generate a fresh set of 4 default goals with new ids (for a brand-new challenge). */
export function freshDefaultGoals(): GoalDef[] {
  return DEFAULT_GOALS.map((g) => ({ ...g }));
}
