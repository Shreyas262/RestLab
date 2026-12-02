import type { ExecutionStrategy } from "@/domain/request/schema";
import { executeInBrowser } from "./browser-executor";
import type { Executor } from "./contract/executor";
import { executeThroughProxy } from "./proxy-executor";

const EXECUTORS: Readonly<Record<ExecutionStrategy, Executor>> = {
  browser: executeInBrowser,
  proxy: executeThroughProxy,
};

/** Runs the request with the strategy the user chose, and only that one (ADR-005). */
export const executeRequest: Executor = (request, signal) =>
  EXECUTORS[request.strategy](request, signal);
