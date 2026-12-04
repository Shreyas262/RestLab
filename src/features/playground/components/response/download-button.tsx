import { DownloadIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { bodyFile } from "@/domain/response/body-file";
import type { NormalizedResponse } from "@/domain/response/model";
import { saveFile } from "../../save-file";

interface DownloadButtonProps {
  response: NormalizedResponse;
  /** Only the icon, where the button stands next to others. */
  compact?: boolean;
}

export function DownloadButton({
  response,
  compact = false,
}: DownloadButtonProps) {
  return (
    <Button
      type="button"
      variant="outline"
      size={compact ? "icon-sm" : "sm"}
      aria-label={compact ? "Download body" : undefined}
      title={compact ? "Download body" : undefined}
      onClick={() => {
        // Made only now, because decoding a large body takes memory.
        const file = bodyFile(response);
        if (file) saveFile(file);
      }}
    >
      <DownloadIcon aria-hidden="true" />
      {!compact && "Download body"}
    </Button>
  );
}
