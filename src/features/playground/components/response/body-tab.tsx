import { SearchIcon } from "lucide-react";
import { useRef } from "react";
import { flushSync } from "react-dom";
import { Button } from "@/components/ui/button";
import type { NormalizedResponse } from "@/domain/response/model";
import {
  useBodySearch,
  type BodySearchState,
} from "../../hooks/use-body-search";
import { bodyView, formatBytes, type BodyView } from "../../response-view";
import { CodeBlock } from "./code-block";
import { COPY_CORNER_CLASS, CopyButton } from "./copy-button";
import { DownloadButton } from "./download-button";
import { FIND_BOX_HEIGHT, FindBox } from "./find-box";
import { ImagePreview } from "./image-preview";
import { JsonView } from "./json-view";
import { TextPieces } from "./text-pieces";

interface BodyTabProps {
  response: NormalizedResponse;
  search: BodySearchState;
  onSearchChange: (search: BodySearchState) => void;
}

export function BodyTab({ response, search, onSearchChange }: BodyTabProps) {
  const view = bodyView(response);

  switch (view.kind) {
    case "json":
    case "text":
      return (
        <TextBody
          view={view}
          response={response}
          search={search}
          onSearchChange={onSearchChange}
        />
      );
    case "image":
      return (
        <div className="flex flex-col gap-2">
          <div className={COPY_CORNER_CLASS}>
            <DownloadButton response={response} />
          </div>
          <ImagePreview base64={view.base64} mimeType={view.mimeType} />
        </div>
      );
    case "binary":
      return (
        <div className="flex flex-col items-start gap-3">
          <p>
            Binary content is not displayed.{" "}
            <span className="font-mono text-muted-foreground">
              {response.contentType ?? "No content type"} ·{" "}
              {formatBytes(response.sizeBytes)}
            </span>
          </p>
          <DownloadButton response={response} />
        </div>
      );
    case "empty":
      return <p className="text-muted-foreground">The response has no body.</p>;
    case "unreadable":
      return (
        <div className="flex flex-col items-start gap-3">
          <p>
            <span className="font-medium">Processing error:</span>{" "}
            {view.message}
          </p>
          <DownloadButton response={response} />
        </div>
      );
  }
}

interface TextBodyProps extends BodyTabProps {
  view: Extract<BodyView, { kind: "json" | "text" }>;
}

function TextBody({ view, response, search, onSearchChange }: TextBodyProps) {
  const textRef = useRef<HTMLPreElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const searchButtonRef = useRef<HTMLButtonElement>(null);
  const { result, move } = useBodySearch(
    search,
    view.text,
    response,
    textRef,
    FIND_BOX_HEIGHT,
  );
  // Room above the text, so the box never covers the first lines for good.
  const roomForBox = search.open ? "pt-14" : undefined;

  function openSearch() {
    // The field must be on the page before it can get focus.
    flushSync(() => onSearchChange({ ...search, open: true }));
    inputRef.current?.focus();
    inputRef.current?.select();
  }

  function closeSearch() {
    onSearchChange({ ...search, open: false });
    searchButtonRef.current?.focus();
  }

  return (
    <div className="flex flex-col gap-2 xl:min-h-0 xl:flex-1">
      {view.kind === "text" && view.note && (
        <p>
          <span className="font-medium">Note:</span> {view.note}
        </p>
      )}
      <div className={COPY_CORNER_CLASS}>
        <Button
          ref={searchButtonRef}
          type="button"
          variant="outline"
          size="sm"
          aria-label="Search in body"
          aria-expanded={search.open}
          title="Search in body"
          className="group/search gap-0"
          onClick={search.open ? closeSearch : openSearch}
        >
          <SearchIcon aria-hidden="true" />
          {/* Slides open where there is room for it. */}
          <span
            aria-hidden="true"
            className="hidden max-w-0 overflow-hidden transition-[max-width,padding] duration-200 group-hover/search:max-w-16 group-hover/search:pl-1 group-focus-visible/search:max-w-16 group-focus-visible/search:pl-1 @md:inline"
          >
            Search
          </span>
        </Button>
        <CopyButton text={view.text} />
        <DownloadButton response={response} compact />
      </div>
      <div className="relative flex min-w-0 flex-col xl:min-h-0 xl:flex-1">
        {search.open && (
          <FindBox
            inputRef={inputRef}
            query={search.query}
            onQueryChange={(query) => onSearchChange({ ...search, query })}
            result={result}
            onMove={move}
            onClose={closeSearch}
          />
        )}
        {view.kind === "json" ? (
          <JsonView
            ref={textRef}
            label="Response body"
            tokens={view.tokens}
            className={roomForBox}
          />
        ) : (
          <CodeBlock ref={textRef} label="Response body" className={roomForBox}>
            <TextPieces text={view.text} />
          </CodeBlock>
        )}
      </div>
    </div>
  );
}
