import { isWithinFormatLimit } from "@/domain/response/display";
import { tokenizeJson } from "@/domain/response/json-tokens";
import type { NormalizedResponse } from "@/domain/response/model";
import { overviewValue } from "../../response-view";
import { CodeBlock } from "./code-block";
import { COPY_CORNER_CLASS, CopyButton } from "./copy-button";
import { JsonView } from "./json-view";
import { TextPieces } from "./text-pieces";

export function OverviewTab({ response }: { response: NormalizedResponse }) {
  const text = JSON.stringify(overviewValue(response), null, 2);
  // Character count stands in for bytes here; the text is already formatted.
  const tokens = isWithinFormatLimit(text.length) ? tokenizeJson(text) : null;

  return (
    <div className="flex flex-col gap-2 xl:min-h-0 xl:flex-1">
      <div className={COPY_CORNER_CLASS}>
        <CopyButton text={text} />
      </div>
      {tokens ? (
        <JsonView label="Normalized response" tokens={tokens} />
      ) : (
        <CodeBlock label="Normalized response">
          <TextPieces text={text} />
        </CodeBlock>
      )}
    </div>
  );
}
