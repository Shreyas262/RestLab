/**
 * False in builds made on Vercel, whose acceptable use policy prohibits proxies
 * (ADR-039). `next.config.ts` sets the value, and the build inlines it in server
 * and client code, so no setting on a deployment can change it.
 */
export function isProxyAvailable(): boolean {
  return process.env.RESTLAB_PROXY !== "off";
}
