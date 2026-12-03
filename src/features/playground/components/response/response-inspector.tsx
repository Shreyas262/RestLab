import {
  ArrowDownToLineIcon,
  BracesIcon,
  CircleSlashIcon,
  CircleXIcon,
  InfoIcon,
  LayoutListIcon,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Panel } from "@/components/panel";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { FailureResult } from "@/execution/contract/result";
import { GUIDE_PATH, guideHref } from "@/features/guide/guide-topics";
import type { ExecutionState } from "../../hooks/use-execution";
import { failureHint } from "../../response-view";
import { BodyTab } from "./body-tab";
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

const linkClass =
  "rounded-sm text-foreground underline underline-offset-4 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none";

function isResponseTab(value: string): value is ResponseTab {
  return (RESPONSE_TABS as readonly string[]).includes(value);
}

interface ResponseInspectorProps {
  state: ExecutionState;
}

/**
 * Only the short status text is a live region, so a large body is never read out.
 * The selected tab survives new responses.
 */
export function ResponseInspector({ state }: ResponseInspectorProps) {
  const [tab, setTab] = useState<ResponseTab>("body");
  const result = state.status === "completed" ? state.result : null;
  const hint = result?.kind === "failure" ? failureHint(result) : null;

  return (
    <Panel title="Response" icon={ArrowDownToLineIcon}>
      <div className="@container flex min-w-0 flex-col gap-4">
        <div role="status" className="flex flex-col gap-2">
          {state.status === "idle" && (
            <p className="text-muted-foreground">
              Send a request to see the response.
            </p>
          )}
          {state.status === "executing" && <p>Sending request…</p>}
          {result?.kind === "response" && (
            <>
              <ResponseSummary response={result.response} />
              {result.response.processingError && (
                <p>
                  <span className="font-medium">Processing error:</span>{" "}
                  {result.response.processingError.message}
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
            <SampleLinks />
            <p className="text-muted-foreground">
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

        {result?.kind === "response" && (
          <Tabs
            className="animate-in gap-3 duration-300 fade-in-0 slide-in-from-bottom-1"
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
                    <Icon aria-hidden="true" className="hidden @sm:block" />
                    {label}
                  </TabsTrigger>
                );
              })}
            </TabsList>
            <TabsContent value="overview">
              <OverviewTab response={result.response} />
            </TabsContent>
            <TabsContent value="body">
              <BodyTab response={result.response} />
            </TabsContent>
            <TabsContent value="metadata">
              <MetadataTab response={result.response} />
            </TabsContent>
          </Tabs>
        )}
      </div>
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
