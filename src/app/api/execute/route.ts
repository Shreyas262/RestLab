import { handleExecute } from "@/server/proxy/handle-execute";

export function POST(request: Request): Promise<Response> {
  return handleExecute(request);
}
