import { useEffect, useEffectEvent, useRef, useState } from "react";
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
 * `cleared` marks the idle state that a Clear returned to (ADR-051).
 */
export type ExecutionState =
  | { status: "idle"; cleared?: true }
  | { status: "executing"; previous?: ResponseResult }
  | { status: "completed"; result: ExecutionResult; previous?: ResponseResult };

function shownResponse(state: ExecutionState): ResponseResult | undefined {
  if (state.status === "idle") return undefined;
  if (state.status === "completed" && state.result.kind === "response") {
    return state.result;
  }
  return state.previous;
}

/** Called once with the outcome, also when the request is cancelled. */
type OnSettled = (result: ExecutionResult, sentAt: number) => void;

interface CurrentExecution {
  controller: AbortController;
  strategy: ExecutionStrategy;
  sentAt: number;
  onSettled?: OnSettled;
}

/**
 * Owns the execution state machine (ADR-010). Only the execution held in
 * `current` may write state, so a cancelled, superseded, or unmounted
 * execution can never overwrite newer state.
 */
export function useExecution(executor: Executor = executeRequest) {
  const [state, setState] = useState<ExecutionState>({ status: "idle" });
  const current = useRef<CurrentExecution | null>(null);

  // Cancel settles immediately rather than waiting for the executor to notice the abort.
  function cancel() {
    const execution = current.current;
    if (!execution) return;

    current.current = null;
    execution.controller.abort();
    const result = failureResult("CANCELLED", execution.strategy);
    setState((before) => ({
      status: "completed",
      result,
      previous: shownResponse(before),
    }));
    execution.onSettled?.(result, execution.sentAt);
  }

  // Next.js hides a page instead of unmounting it when the user opens another one, and
  // keeps its state. Without settling, the page would wait for the aborted request forever.
  const cancelOnLeave = useEffectEvent(cancel);
  useEffect(() => () => cancelOnLeave(), []);

  async function send(request: RequestConfig, onSettled?: OnSettled) {
    if (current.current) return;

    const execution: CurrentExecution = {
      controller: new AbortController(),
      strategy: request.strategy,
      sentAt: Date.now(),
      onSettled,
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
    onSettled?.(result, execution.sentAt);
  }

  /** Forgets a finished outcome. A running request is never cleared; it can be cancelled (ADR-051). */
  function clear() {
    if (current.current) return;
    setState((before) =>
      before.status === "completed"
        ? { status: "idle", cleared: true }
        : before,
    );
  }

  return { state, send, cancel, clear };
}
