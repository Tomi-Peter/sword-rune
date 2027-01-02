// Stage 16: build identity injected by vite.config.ts.
// BUILD_ID is a deterministic 10-hex hash of the shipped sources (see
// phase1/build-id.mjs). It versions audio/pack URLs (?v=) and the service
// worker registration (?v=) so a new deploy is fetched instead of served
// from an old SW / HTTP cache. The 'dev' fallback keeps Node unit tests
// (where the Vite define is absent) working without special casing.
declare const __BUILD_ID__: string | undefined;

export const BUILD_ID: string = typeof __BUILD_ID__ === 'string' && __BUILD_ID__ ? __BUILD_ID__ : 'dev';

/** Version query for static assets whose filenames are not content-hashed. */
export function assetVersionQuery(version: string = BUILD_ID): string {
  return version ? `?v=${encodeURIComponent(version)}` : '';
}
