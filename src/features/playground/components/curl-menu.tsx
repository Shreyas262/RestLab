import {
  ChevronDownIcon,
  ClipboardPasteIcon,
  CopyIcon,
  TerminalIcon,
} from "lucide-react";
import { useRef } from "react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface CurlMenuProps {
  onImport: () => void;
  /** Runs during the click, because some browsers allow copying only then. Returns false when the request has errors. */
  onCopy: () => boolean;
  /** Shows those errors and moves focus to the first one. */
  onCopyRefused: () => void;
}

/** Brings a request in from a `curl` command, or copies it as one. */
export function CurlMenu({ onImport, onCopy, onCopyRefused }: CurlMenuProps) {
  const afterClose = useRef<"import" | "refused" | null>(null);

  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="outline"
          size="sm"
          aria-label="cURL"
          title="Import or copy as cURL"
          className="shadow-xs"
        >
          <TerminalIcon aria-hidden="true" />
          <span className="hidden @xl/card-header:inline">cURL</span>
          <ChevronDownIcon
            aria-hidden="true"
            className="hidden @xl/card-header:block"
          />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        className="w-auto"
        onCloseAutoFocus={(event) => {
          const next = afterClose.current;
          afterClose.current = null;
          // Only now, so the dialog finds focus on the menu button and can return it there.
          if (next === "import") onImport();
          if (next === "refused") {
            event.preventDefault();
            onCopyRefused();
          }
        }}
      >
        <DropdownMenuItem
          onSelect={() => {
            afterClose.current = "import";
          }}
        >
          <ClipboardPasteIcon aria-hidden="true" />
          Import cURL
        </DropdownMenuItem>
        <DropdownMenuItem
          onSelect={() => {
            if (!onCopy()) afterClose.current = "refused";
          }}
        >
          <CopyIcon aria-hidden="true" />
          Copy as cURL
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
