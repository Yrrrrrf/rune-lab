/**
 * Placeholder: scripts/build.nu replaces it with the version in the root
 * deno.json, and fails the build if it can't find it.
 */
const VERSION: string = "0.0.0-dev";

/** The rune-lab version. Reads "0.0.0-dev" when running from source. */
export const version = (): string => VERSION;
