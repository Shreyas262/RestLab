import { useEffect, useRef, useState } from "react";
import type { ExecutionStrategy, RequestConfig } from "@/domain/request/schema";
import type { Executor } from "@/execution/contract/executor";
import {
  failureResult,
  type ExecutionResult,
  type ResponseResult,
} from "@/execution/contract/result";
import { executeRequest } from "@/execution/execute-request";

/**
 * `previous` is the last response, which stays on the page while the next request
 * runs and after it is cancelled. Any other outcome replaces it (ADR-041).
 */
export type ExecutionState =
  | { status: "idle" }
  | { status: "executing"; previous?: ResponseResult }
  | { status: "completed"; result: ExecutionResult; previous?: ResponseResult };

function shownResponse(state: ExecutionState): ResponseResult | undefined {
  if (state.status === "idle") return undefined;
  if (state.status === "completed" && state.result.kind === "response") {
    return state.result;
  }
  return state.previous;
}

interface CurrentExecution {
  controller: AbortController;
  strategy: ExecutionStrategy;
}

/**
 * Owns the execution state machine (ADR-010). Only the execution held in
 * `current` may write state, so a cancelled, superseded, or unmounted
 * execution can never overwrite newer state.
 */
export function useExecution(executor: Executor = executeRequest) {
  const [state, setState] = useState<ExecutionState>({ status: "idle" });
  const current = useRef<CurrentExecution | null>(null);

  useEffect(() => {
    return () => {
      current.current?.controller.abort();
      current.current = null;
    };
  }, []);

  async function send(request: RequestConfig) {
    if (current.current) return;

    const execution: CurrentExecution = {
      controller: new AbortController(),
      strategy: request.strategy,
    };
    current.current = execution;
    setState((before) => ({
      status: "executing",
      previous: shownResponse(before),
    }));

    const result = await executor(request, execution.controller.signal);
    if (current.current !== execution) return;

    current.current = null;
    setState({ status: "completed", result });
  }

  // Cancel settles immediately rather than waiting for the executor to notice the abort.
  function cancel() {
    const execution = current.current;
    if (!execution) return;

    current.current = null;
    execution.controller.abort();
    setState((before) => ({
      status: "completed",
      result: failureResult("CANCELLED", execution.strategy),
      previous: shownResponse(before),
    }));
  }

  return { state, send, cancel };
}
