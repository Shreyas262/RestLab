import { useId } from "react";
import { useWatch, type Control, type UseFormRegister } from "react-hook-form";
import { Label } from "@/components/ui/label";
import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select";
import {
  EXECUTION_STRATEGIES,
  type ExecutionStrategy,
  type RequestConfig,
} from "@/domain/request/schema";
import { isProxyAvailable } from "@/execution/proxy-availability";
import { STRATEGY_LABELS } from "../response-view";

const DESCRIPTIONS: Readonly<Record<ExecutionStrategy, string>> = {
  browser: "Sent from your browser. The API must allow CORS.",
  proxy:
    "Sent through the RestLab server. It can't reach localhost or private networks.",
};

const DESCRIPTIONS_WITHOUT_PROXY: typeof DESCRIPTIONS = {
  browser:
    "Sent from your browser. Backend proxy only works when you run RestLab yourself.",
  proxy:
    "This site can't send through the proxy. Choose Browser-direct, or run RestLab yourself.",
};

interface StrategySelectProps {
  control: Control<RequestConfig>;
  register: UseFormRegister<RequestConfig>;
}

export function StrategySelect({ control, register }: StrategySelectProps) {
  const id = useId();
  const selectId = `${id}-strategy`;
  const descriptionId = `${id}-description`;
  const strategy = useWatch({ control, name: "strategy" });
  const proxyAvailable = isProxyAvailable();
  const descriptions = proxyAvailable
    ? DESCRIPTIONS
    : DESCRIPTIONS_WITHOUT_PROXY;

  return (
    <div className="@container w-full">
      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm @sm:flex-nowrap">
        <Label htmlFor={selectId} className="shrink-0">
          Send from
        </Label>
        <NativeSelect
          id={selectId}
          size="sm"
          className="shrink-0 rounded-lg bg-background"
          aria-describedby={descriptionId}
          {...register("strategy")}
        >
          {EXECUTION_STRATEGIES.map((value) => (
            // Disabled, not left out: a template saved with the proxy must keep showing its strategy.
            <NativeSelectOption
              key={value}
              value={value}
              disabled={value === "proxy" && !proxyAvailable}
            >
              {STRATEGY_LABELS[value]}
            </NativeSelectOption>
          ))}
        </NativeSelect>
        <p
          id={descriptionId}
          className="min-w-0 text-xs text-balance text-muted-foreground"
        >
          {descriptions[strategy]}
        </p>
      </div>
    </div>
  );
}
