import {
  BracesIcon,
  CircleAlertIcon,
  ListIcon,
  SlidersHorizontalIcon,
  type LucideIcon,
} from "lucide-react";
import {
  useFormState,
  useWatch,
  type Control,
  type UseFormRegister,
  type UseFormSetValue,
} from "react-hook-form";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { KeyValueRow, RequestConfig } from "@/domain/request/schema";
import {
  isRequestTab,
  REQUEST_TABS,
  tabHasErrors,
  type RequestTab,
} from "../first-error-tab";
import { BodyEditor } from "./body-editor";
import { HeadersTab } from "./headers-tab";
import { KeyValueRows } from "./key-value-rows";

const TABS: Readonly<Record<RequestTab, { label: string; icon: LucideIcon }>> =
  {
    params: { label: "Params", icon: SlidersHorizontalIcon },
    headers: { label: "Headers", icon: ListIcon },
    body: { label: "Body", icon: BracesIcon },
  };

/** Rows that will be sent. A header name is trimmed first, but a parameter can be a space. */
function countInUse(
  rows: readonly KeyValueRow[],
  nameOf: (key: string) => string = (key) => key,
): number {
  return rows.filter((row) => row.enabled && nameOf(row.key) !== "").length;
}

interface RequestTabsProps {
  control: Control<RequestConfig>;
  register: UseFormRegister<RequestConfig>;
  setValue: UseFormSetValue<RequestConfig>;
  activeTab: RequestTab;
  onTabChange: (tab: RequestTab) => void;
}

export function RequestTabs({
  control,
  register,
  setValue,
  activeTab,
  onTabChange,
}: RequestTabsProps) {
  const { errors } = useFormState({ control });
  const [params, headers] = useWatch({ control, name: ["params", "headers"] });
  const counts: Readonly<Record<RequestTab, number>> = {
    params: countInUse(params),
    headers: countInUse(headers, (key) => key.trim()),
    body: 0,
  };

  return (
    <Tabs
      className="@container gap-3"
      value={activeTab}
      onValueChange={(value) => {
        if (isRequestTab(value)) onTabChange(value);
      }}
    >
      <TabsList aria-label="Request details">
        {REQUEST_TABS.map((tab) => {
          const { label, icon: Icon } = TABS[tab];
          return (
            <TabsTrigger key={tab} value={tab} className="px-2.5">
              <Icon aria-hidden="true" className="hidden @sm:block" />
              {label}
              {counts[tab] > 0 && (
                <>
                  <Badge
                    variant="secondary"
                    aria-hidden="true"
                    className="h-4.5 min-w-4.5 bg-foreground/10 px-1 font-mono text-foreground"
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
      <TabsContent value="params">
        <KeyValueRows
          name="params"
          noun="parameter"
          control={control}
          register={register}
        />
      </TabsContent>
      <TabsContent value="headers">
        <HeadersTab control={control} register={register} />
      </TabsContent>
      <TabsContent value="body">
        <BodyEditor control={control} register={register} setValue={setValue} />
      </TabsContent>
    </Tabs>
  );
}
