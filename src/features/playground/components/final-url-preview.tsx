import { CornerDownRightIcon } from "lucide-react";
import { useWatch, type Control } from "react-hook-form";
import { buildFinalUrl } from "@/domain/request/build-url";
import type { RequestConfig } from "@/domain/request/schema";

interface FinalUrlPreviewProps {
  control: Control<RequestConfig>;
}

/** The address that will be requested, shown only when it differs from the one in the URL field. */
export function FinalUrlPreview({ control }: FinalUrlPreviewProps) {
  const [url, params] = useWatch({ control, name: ["url", "params"] });
  const finalUrl = buildFinalUrl(url, params);
  const typed = url.trim();
  // A bare host gets a slash, which is not worth a line.
  if (finalUrl === null || finalUrl === typed || finalUrl === `${typed}/`) {
    return null;
  }

  return (
    <p className="flex min-w-0 gap-1.5 text-xs text-muted-foreground">
      <CornerDownRightIcon
        aria-hidden="true"
        className="mt-px size-3.5 shrink-0"
      />
      <span className="min-w-0">
        Final URL:{" "}
        <code className="font-mono break-all text-foreground">{finalUrl}</code>
      </span>
    </p>
  );
}
