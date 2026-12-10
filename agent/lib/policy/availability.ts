import registry from "./availability.json";

export interface Availability {
  scope: "all" | "pro" | "beta" | "internal";
  mustNotice?: boolean;
  terms?: string[];
}

export type Registry = Record<string, Availability>;

/** Swap this for a LaunchDarkly / entitlement API call. Unknown ids must stay unknown. */
export function loadRegistry(): Registry {
  const { _comment, ...entries } = registry;
  return entries as Registry;
}
