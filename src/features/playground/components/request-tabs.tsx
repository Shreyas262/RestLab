import {
  BracesIcon,
  CircleAlertIcon,
  ListIcon,
  SlidersHorizontalIcon,
  type LucideIcon,
} from "lucide-react";
import {
  useFormState,
  type Control,
  type UseFormRegister,
} from "react-hook-form";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { RequestConfig } from "@/domain/request/schema";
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

interface RequestTabsProps {
  control: Control<RequestConfig>;
  register: UseFormRegister<RequestConfig>;
  activeTab: RequestTab;
  onTabChange: (tab: RequestTab) => void;
}

export function RequestTabs({
  control,
  register,
  activeTab,
  onTabChange,
}: RequestTabsProps) {
  const { errors } = useFormState({ control });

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
        <BodyEditor control={control} register={register} />
      </TabsContent>
    </Tabs>
  );
}
