import { cn } from "@/lib/utils";
import type { StatusTone } from "@/lib/constants";

export function StatusBadge({
  label,
  tone = "neutral",
  className,
  title,
}: {
  label: string;
  tone?: StatusTone;
  className?: string;
  title?: string;
}) {
  return (
    <span
      title={title}
      className={cn(
        `status-${tone}`,
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium",
        className,
      )}
      style={{ backgroundColor: "var(--status-bg)", color: "var(--status-fg)" }}
    >
      <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: "var(--status-dot)" }} />
      {label}
    </span>
  );
}
