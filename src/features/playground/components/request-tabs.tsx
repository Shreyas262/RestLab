import {
  BracesIcon,
  CircleAlertIcon,
  KeyRoundIcon,
  ListIcon,
  SlidersHorizontalIcon,
  type LucideIcon,
} from "lucide-react";
import { useRef, type KeyboardEvent } from "react";
import {
  useFormState,
  useWatch,
  type Control,
  type UseFormClearErrors,
  type UseFormRegister,
  type UseFormSetValue,
} from "react-hook-form";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { credentialToSend } from "@/domain/request/auth";
import type { KeyValueRow, RequestConfig } from "@/domain/request/schema";
import {
  isRequestTab,
  REQUEST_TABS,
  tabHasErrors,
  type RequestTab,
} from "../first-error-tab";
import { AuthTab } from "./auth-tab";
import { BodyEditor } from "./body-editor";
import { HeadersTab } from "./headers-tab";
import { KeyValueRows } from "./key-value-rows";

const TABS: Readonly<Record<RequestTab, { label: string; icon: LucideIcon }>> =
  {
    params: { label: "Params", icon: SlidersHorizontalIcon },
    auth: { label: "Auth", icon: KeyRoundIcon },
    headers: { label: "Headers", icon: ListIcon },
    body: { label: "Body", icon: BracesIcon },
  };

// Many rows scroll by themselves, so Send stays in view. The padding keeps focus outlines from being cut off.
// It is positioned, or Radix's hidden checkbox inputs would stick out and make the page scroll.
const ROWS_CLASS =
  "relative min-w-0 xl:-m-1 xl:min-h-0 xl:overflow-y-auto xl:p-1";

/** Rows that will be sent. A header name is trimmed first, but a parameter can be a space. */
function countInUse(
  rows: readonly KeyValueRow[],
  nameOf: (key: string) => string = (key) => key,
): number {
  return rows.filter((row) => row.enabled && nameOf(row.key) !== "").length;
}

/**
 * Radix only listens to Up and Down on a vertical list. Left and Right are needed
 * too, because the list lies flat in a narrow pane. Focusing a tab selects it.
 */
function moveSideways(event: KeyboardEvent<HTMLDivElement>) {
  const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
  if (step === undefined) return;
  const tabs = Array.from(
    event.currentTarget.querySelectorAll<HTMLElement>('[role="tab"]'),
  );
  const current = tabs.findIndex((tab) => tab === event.target);
  if (current === -1) return;
  event.preventDefault();
  tabs[(current + step + tabs.length) % tabs.length].focus();
}

interface RequestTabsProps {
  control: Control<RequestConfig>;
  register: UseFormRegister<RequestConfig>;
  setValue: UseFormSetValue<RequestConfig>;
  clearErrors: UseFormClearErrors<RequestConfig>;
  activeTab: RequestTab;
  onTabChange: (tab: RequestTab) => void;
}

export function RequestTabs({
  control,
  register,
  setValue,
  clearErrors,
  activeTab,
  onTabChange,
}: RequestTabsProps) {
  const authTab = useRef<HTMLButtonElement>(null);
  const { errors } = useFormState({ control });
  const [url, params, headers, auth] = useWatch({
    control,
    name: ["url", "params", "headers", "auth"],
  });
  const counts: Readonly<Record<RequestTab, number>> = {
    params: countInUse(params),
    auth: credentialToSend({ url, params, headers, auth }) ? 1 : 0,
    headers: countInUse(headers, (key) => key.trim()),
    body: 0,
  };

  return (
    // Beside the list, the fields of a narrow pane would be too small to use, so there it stays on top.
    <div className="@container xl:flex xl:min-h-48 xl:flex-1 xl:flex-col">
      <Tabs
        orientation="vertical"
        className="flex-col gap-3 @sm:flex-row @sm:gap-4 xl:min-h-0 xl:flex-1"
        value={activeTab}
        onValueChange={(value) => {
          if (isRequestTab(value)) onTabChange(value);
        }}
      >
        <TabsList
          aria-label="Request details"
          onKeyDown={moveSideways}
          // With counts and error marks, the tabs can need a second row on a phone.
          className="shrink-0 flex-wrap justify-start self-start group-data-vertical/tabs:h-fit group-data-vertical/tabs:flex-row @sm:min-w-32 @sm:flex-nowrap @sm:group-data-vertical/tabs:flex-col"
        >
          {REQUEST_TABS.map((tab) => {
            const { label, icon: Icon } = TABS[tab];
            return (
              <TabsTrigger
                key={tab}
                ref={tab === "auth" ? authTab : undefined}
                value={tab}
                className="h-6.5 px-2.5 group-data-vertical/tabs:w-auto @sm:h-8 @sm:flex-none @sm:group-data-vertical/tabs:w-full"
              >
                <Icon aria-hidden="true" className="hidden @sm:block" />
                {label}
                {counts[tab] > 0 && (
                  <>
                    <Badge
                      variant="secondary"
                      aria-hidden="true"
                      className="h-4.5 min-w-4.5 @sm:ml-auto bg-foreground/10 px-1 font-mono text-foreground"
                    >
                      {counts[tab]}
                    </Badge>
                    <span className="sr-only"> ({counts[tab]} in use)</span>
                  </>
                )}
                {tabHasErrors(errors, tab) && (
                  <>
                    <CircleAlertIcon
                      aria-hidden="true"
                      className="text-destructive"
                    />
                    <span className="sr-only"> (has errors)</span>
                  </>
                )}
              </TabsTrigger>
            );
          })}
        </TabsList>
        <TabsContent value="params" className={ROWS_CLASS}>
          <KeyValueRows
            name="params"
            noun="parameter"
            control={control}
            register={register}
          />
        </TabsContent>
        <TabsContent value="auth" className={ROWS_CLASS}>
          <AuthTab control={control} clearErrors={clearErrors} />
        </TabsContent>
        <TabsContent value="headers" className={ROWS_CLASS}>
          <HeadersTab
            control={control}
            register={register}
            onOpenAuth={() => {
              onTabChange("auth");
              authTab.current?.focus();
            }}
          />
        </TabsContent>
        <TabsContent
          value="body"
          className="min-w-0 xl:flex xl:min-h-0 xl:flex-col"
        >
          <BodyEditor
            control={control}
            register={register}
            setValue={setValue}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}
