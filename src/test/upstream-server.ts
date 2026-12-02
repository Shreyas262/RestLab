import { once } from "node:events";
import { createServer, type RequestListener } from "node:http";

export interface UpstreamServer {
  port: number;
  close: () => Promise<void>;
}

/** An HTTP server on the loopback address, standing in for an upstream API. */
export async function startUpstream(
  listener: RequestListener,
): Promise<UpstreamServer> {
  const server = createServer(listener);
  server.listen(0, "127.0.0.1");
  await once(server, "listening");

  const address = server.address();
  if (address === null || typeof address === "string") {
    throw new Error("The test server has no port.");
  }

  return {
    port: address.port,
    close: async () => {
      const closed = once(server, "close");
      server.close();
      server.closeAllConnections();
      await closed;
    },
  };
}
