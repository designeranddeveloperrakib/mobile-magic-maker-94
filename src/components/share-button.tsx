import { Share2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { shareProgress, type ShareLine } from "@/lib/share";
import { toast } from "sonner";

/** Manually-initiated share button that produces an attractive share card. */
export function ShareButton({
  title,
  lines,
  label = "Share",
  size = "sm",
}: {
  title: string;
  lines: ShareLine[];
  label?: string;
  size?: "sm" | "default";
}) {
  const handle = async () => {
    await shareProgress(title, lines);
    toast.success("Shared");
  };
  return (
    <Button variant="outline" size={size} onClick={handle} className="shrink-0">
      <Share2 className="h-4 w-4" /> {label}
    </Button>
  );
}
