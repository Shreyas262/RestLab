import { LinkIcon } from "lucide-react";
import { useWatch, type Control } from "react-hook-form";
import { buildFinalUrl } from "@/domain/request/build-url";
import type { RequestConfig } from "@/domain/request/schema";

interface FinalUrlPreviewProps {
  control: Control<RequestConfig>;
}

export function FinalUrlPreview({ control }: FinalUrlPreviewProps) {
  const [url, params] = useWatch({ control, name: ["url", "params"] });
  const finalUrl = buildFinalUrl(url, params);

  return (
    <div className="flex min-w-0 gap-2 rounded-lg border border-dashed bg-muted/50 px-3 py-2 text-sm">
      <LinkIcon
        aria-hidden="true"
        className="mt-0.5 size-4 shrink-0 text-muted-foreground"
      />
      <p className="min-w-0">
        <span className="text-muted-foreground">Final URL: </span>
        {finalUrl === null ? (
          <span className="text-muted-foreground">
            Enter a valid URL to see the final request URL.
          </span>
        ) : (
          <code className="font-mono break-all">{finalUrl}</code>
        )}
      </p>
    </div>
  );
}
