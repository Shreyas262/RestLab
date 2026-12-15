import {
  ArrowDownToLineIcon,
  BracesIcon,
  CircleSlashIcon,
  CircleXIcon,
  EraserIcon,
  InfoIcon,
  LayoutListIcon,
  SendIcon,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { useRef, useState } from "react";
import { Panel } from "@/components/panel";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { FailureResult } from "@/execution/contract/result";
import { GUIDE_PATH, guideHref } from "@/features/guide/guide-topics";
import { cn } from "@/lib/utils";
import type { BodySearchState } from "../../hooks/use-body-search";
import type { ExecutionState } from "../../hooks/use-execution";
import { failureHint } from "../../response-view";
import { BodyTab } from "./body-tab";
import { ClearResponseDialog } from "./clear-response-dialog";
import { MetadataTab } from "./metadata-tab";
import { OverviewTab } from "./overview-tab";
import { ResponseSummary } from "./response-summary";
import { SampleLinks } from "./sample-links";

const RESPONSE_TABS = ["overview", "body", "metadata"] as const;
type ResponseTab = (typeof RESPONSE_TABS)[number];

const TABS: Readonly<Record<ResponseTab, { label: string; icon: LucideIcon }>> =
  {
    overview: { label: "Overview", icon: LayoutListIcon },
    body: { label: "Body", icon: BracesIcon },
    metadata: { label: "Metadata", icon: InfoIcon },
  };

const FILL_CLASS = "xl:flex xl:min-h-0 xl:flex-col";

const linkClass =
  "rounded-sm text-foreground underline underline-offset-4 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none";

function isResponseTab(value: string): value is ResponseTab {
  return (RESPONSE_TABS as readonly string[]).includes(value);
}

interface ResponseInspectorProps {
  state: ExecutionState;
  /** Returns the execution state to idle. */
  onClear: () => void;
}

/**
 * Only the short status text is a live region, so a large body is never read out.
 * The last response stays in place while the next request runs, so the page does not
 * jump and the selected tab and scroll position survive (ADR-041).
 */
export function ResponseInspector({ state, onClear }: ResponseInspectorProps) {
  const [tab, setTab] = useState<ResponseTab>("body");
  const [search, setSearch] = useState<BodySearchState>({
    open: false,
    query: "",
  });
  const [confirmingClear, setConfirmingClear] = useState(false);
  // Set by Clear, so the closing dialog sends focus to the samples instead of the button, which is gone.
  const cleared = useRef(false);
  const firstSampleRef = useRef<HTMLAnchorElement>(null);
  const executing = state.status === "executing";
  const result = state.status === "completed" ? state.result : null;
  const current = result?.kind === "response" ? result : undefined;
  const previous = state.status === "idle" ? undefined : state.previous;
  const shown = current ?? previous;
  const hint = result?.kind === "failure" ? failureHint(result) : null;
  // Also while the next request runs with the last response in view, but then disabled (ADR-051).
  const clearable = result !== null || (executing && shown !== undefined);
  const showPreviousMarker = !current && previous !== undefined;

  return (
    <Panel
      title="Response"
      icon={ArrowDownToLineIcon}
      titleNote={
        executing && (
          // The live region below says the same to assistive technology.
          <span
            aria-hidden="true"
            className="flex animate-in items-center gap-1.5 text-muted-foreground fade-in-0"
          >
            <Spinner />
            Sending request…
          </span>
        )
      }
      actions={
        (showPreviousMarker || clearable) && (
          <>
            {showPreviousMarker && (
              <Badge variant="outline">Previous response</Badge>
            )}
            {clearable && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                // The history has a Clear button too; the name tells them apart.
                aria-label="Clear response"
                title="Clear response"
                disabled={executing}
                className="shadow-xs"
                onClick={() => setConfirmingClear(true)}
              >
                <EraserIcon aria-hidden="true" />
                Clear
              </Button>
            )}
          </>
        )
      }
    >
      <div className="@container flex min-w-0 flex-col gap-4 xl:min-h-0 xl:flex-1">
        <div
          role="status"
          className={cn(
            "flex flex-col gap-2",
            executing && "sr-only",
            state.status === "idle" &&
              "items-center pt-4 text-center xl:mt-auto",
          )}
        >
          {state.status === "idle" && (
            <>
              {state.cleared && <p className="sr-only">Response cleared.</p>}
              <span className="flex size-11 items-center justify-center rounded-xl border bg-muted">
                <SendIcon
                  aria-hidden="true"
                  className="size-5 text-muted-foreground"
                />
              </span>
              <p className="text-base font-medium">
                Send a request to see the response.
              </p>
            </>
          )}
          {executing && <p>Sending request…</p>}
          {current && (
            <>
              <ResponseSummary response={current.response} />
              {current.response.processingError && (
                <p>
                  <span className="font-medium">Processing error:</span>{" "}
                  {current.response.processingError.message}
                </p>
              )}
            </>
          )}
          {result?.kind === "failure" && <FailureSummary result={result} />}
          {hint !== null && <p>{hint}</p>}
        </div>

        {hint !== null && (
          <p className="text-muted-foreground">
            <Link href={guideHref("strategies-and-cors")} className={linkClass}>
              Read about execution strategies and CORS
            </Link>
          </p>
        )}

        {state.status === "idle" && (
          <>
            <SampleLinks firstLinkRef={firstSampleRef} />
            <p className="pb-4 text-center text-muted-foreground xl:mb-auto">
              New here?{" "}
              <Link href={GUIDE_PATH} className={linkClass}>
                Read the guide
              </Link>{" "}
              or{" "}
              <Link href="/apis" className={linkClass}>
                try a public API
              </Link>
              .
            </p>
          </>
        )}

        {executing && !shown && (
          <div aria-hidden="true" className="flex animate-pulse flex-col gap-3">
            <div className="h-6 w-2/5 rounded-md bg-muted" />
            <div className="h-8 w-3/5 rounded-lg bg-muted" />
            <div className="h-40 rounded-md bg-muted" />
          </div>
        )}

        {shown && (
          <div
            className={cn(
              "flex min-w-0 flex-col gap-4 transition-[filter] xl:min-h-0 xl:flex-1",
              // Grey instead of faded, so it stays readable. The delay keeps a fast request from flickering.
              executing && "grayscale delay-150",
            )}
          >
            {!current && <ResponseSummary response={shown.response} />}
            <Tabs
              className="relative animate-in gap-3 duration-300 fade-in-0 slide-in-from-bottom-1 xl:min-h-0 xl:flex-1"
              value={tab}
              onValueChange={(value) => {
                if (isResponseTab(value)) setTab(value);
              }}
            >
              <TabsList aria-label="Response details">
                {RESPONSE_TABS.map((value) => {
                  const { label, icon: Icon } = TABS[value];
                  return (
                    <TabsTrigger key={value} value={value} className="px-2.5">
                      <Icon aria-hidden="true" className="hidden @lg:block" />
                      {label}
                    </TabsTrigger>
                  );
                })}
              </TabsList>
              <TabsContent value="overview" className={FILL_CLASS}>
                <OverviewTab response={shown.response} />
              </TabsContent>
              <TabsContent value="body" className={FILL_CLASS}>
                <BodyTab
                  response={shown.response}
                  search={search}
                  onSearchChange={setSearch}
                />
              </TabsContent>
              <TabsContent
                value="metadata"
                className="relative xl:min-h-40 xl:overflow-y-auto"
              >
                <MetadataTab response={shown.response} />
              </TabsContent>
            </Tabs>
          </div>
        )}
      </div>
      <ClearResponseDialog
        open={confirmingClear}
        onOpenChange={setConfirmingClear}
        onClear={() => {
          cleared.current = true;
          setSearch({ open: false, query: "" });
          onClear();
        }}
        onCloseAutoFocus={(event) => {
          if (!cleared.current) return;
          cleared.current = false;
          event.preventDefault();
          firstSampleRef.current?.focus();
        }}
      />
    </Panel>
  );
}

function FailureSummary({ result }: { result: FailureResult }) {
  const { code, message } = result.failure;
  if (code === "CANCELLED") {
    return (
      <p className="flex items-center gap-2">
        <CircleSlashIcon
          aria-hidden="true"
          className="size-4 shrink-0 text-muted-foreground"
        />
        {message}
      </p>
    );
  }

  return (
    <div className="flex gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3">
      <CircleXIcon
        aria-hidden="true"
        className="mt-0.5 size-4 shrink-0 text-destructive"
      />
      <p className="min-w-0">
        <span className="font-medium">Request failed:</span> {message}{" "}
        <span className="font-mono break-words text-muted-foreground">
          ({code})
        </span>
      </p>
    </div>
  );
}
