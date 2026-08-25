import { getGoalIcon } from "@/lib/goals";

/** Renders a goal icon by its registry key. */
export function GoalIcon({
  icon,
  className,
}: {
  icon: string;
  className?: string;
}) {
  const Icon = getGoalIcon(icon);
  return <Icon className={className} aria-hidden="true" />;
}
