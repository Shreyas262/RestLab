import { cn } from "@/lib/utils";

interface FilterChipProps {
  label: string;
  count: number;
  pressed: boolean;
  onToggle: () => void;
}

export function FilterChip({
  label,
  count,
  pressed,
  onToggle,
}: FilterChipProps) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onToggle}
      className={cn(
        "inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-sm transition-colors",
        pressed
          ? "border-primary bg-primary text-primary-foreground hover:bg-primary/80"
          : "bg-card hover:border-foreground/40 hover:bg-muted",
      )}
    >
      {label}{" "}
      {/* Fixed width, so a changing count never wraps the chips differently. */}
      <span
        className={cn(
          "min-w-[2ch] text-right text-xs tabular-nums",
          !pressed && "text-muted-foreground",
        )}
      >
        {count}
      </span>
    </button>
  );
}
