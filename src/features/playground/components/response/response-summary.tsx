import {
  CircleAlertIcon,
  CircleCheckIcon,
  CircleXIcon,
  CornerUpRightIcon,
  InfoIcon,
  type LucideIcon,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { NormalizedResponse } from "@/domain/response/model";
import { cn } from "@/lib/utils";
import {
  describeOutcome,
  formatBytes,
  formatDuration,
  statusLabel,
  statusTone,
  type StatusTone,
} from "../../response-view";

const TONES: Readonly<
  Record<StatusTone, { icon: LucideIcon; className: string }>
> = {
  success: {
    icon: CircleCheckIcon,
    className: "border-success/30 bg-success/10 text-success",
  },
  redirect: { icon: CornerUpRightIcon, className: "bg-muted" },
  clientError: {
    icon: CircleAlertIcon,
    className: "border-warning/30 bg-warning/10 text-warning",
  },
  serverError: {
    icon: CircleXIcon,
    className: "border-destructive/30 bg-destructive/10 text-destructive",
  },
  other: { icon: InfoIcon, className: "bg-muted" },
};

/** One line: outcome in words, status, duration, size. Never color alone. */
export function ResponseSummary({
  response,
}: {
  response: NormalizedResponse;
}) {
  const { icon: Icon, className } = TONES[statusTone(response.status)];

  return (
    <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
      {/* A server can send a long status text, so the badge may wrap. */}
      <Badge
        variant="outline"
        className={cn(
          "h-auto min-h-6 max-w-full shrink rounded-md text-sm whitespace-normal",
          className,
        )}
      >
        <Icon aria-hidden="true" />
        <span>{describeOutcome(response)}:</span>{" "}
        <span className="min-w-0 font-mono break-words">
          {statusLabel(response)}
        </span>
      </Badge>{" "}
      <span className="font-mono text-muted-foreground">
        · {formatDuration(response.durationMs)} ·{" "}
        {formatBytes(response.sizeBytes)}
      </span>
    </p>
  );
}
