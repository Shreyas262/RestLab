import type { RequestConfig } from "@/domain/request/schema";

/** The editor's starting values. Browser-direct is the default strategy (ADR-020). */
export const DEFAULT_REQUEST: RequestConfig = {
  url: "",
  method: "GET",
  params: [],
  auth: { type: "none" },
  headers: [],
  body: { type: "none", content: "" },
  strategy: "browser",
};
