/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as crew from "../crew.js";
import type * as crons from "../crons.js";
import type * as http from "../http.js";
import type * as lib_access from "../lib/access.js";
import type * as lib_hedraWebhook from "../lib/hedraWebhook.js";
import type * as lib_limits from "../lib/limits.js";
import type * as lib_secrets from "../lib/secrets.js";
import type * as practice from "../practice.js";
import type * as renders from "../renders.js";
import type * as speech from "../speech.js";
import type * as studio from "../studio.js";
import type * as talks from "../talks.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  crew: typeof crew;
  crons: typeof crons;
  http: typeof http;
  "lib/access": typeof lib_access;
  "lib/hedraWebhook": typeof lib_hedraWebhook;
  "lib/limits": typeof lib_limits;
  "lib/secrets": typeof lib_secrets;
  practice: typeof practice;
  renders: typeof renders;
  speech: typeof speech;
  studio: typeof studio;
  talks: typeof talks;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {
  rateLimiter: import("@convex-dev/rate-limiter/_generated/component.js").ComponentApi<"rateLimiter">;
  staticHosting: import("@convex-dev/static-hosting/_generated/component.js").ComponentApi<"staticHosting">;
};
