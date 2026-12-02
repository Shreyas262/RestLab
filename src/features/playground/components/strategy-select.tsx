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
import { STRATEGY_LABELS } from "../response-view";

const DESCRIPTIONS: Readonly<Record<ExecutionStrategy, string>> = {
  browser:
    "Sent from your browser. The API must allow cross-origin requests (CORS).",
  proxy:
    "Sent through the RestLab server. CORS doesn't apply, but localhost and private networks can't be reached.",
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

  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
      <Label htmlFor={selectId}>Send from</Label>
      <NativeSelect
        id={selectId}
        aria-describedby={descriptionId}
        {...register("strategy")}
      >
        {EXECUTION_STRATEGIES.map((value) => (
          <NativeSelectOption key={value} value={value}>
            {STRATEGY_LABELS[value]}
          </NativeSelectOption>
        ))}
      </NativeSelect>
      <p id={descriptionId} className="text-muted-foreground">
        {DESCRIPTIONS[strategy]}
      </p>
    </div>
  );
}
