import { resolveCorpoConfig } from "./config.ts";
import type { CorpoConfig, CorpoRegions, CorpoVariant } from "./types.ts";

export function createCorpoStore(config: CorpoConfig) {
	// Application configuration is instance-local; never persist one app's layout over another.
	let source = config;
	const initial = resolveCorpoConfig(config);
	const state = $state(initial);
	function configure(next: CorpoConfig) {
		Object.assign(state, resolveCorpoConfig(next));
		source = next;
	}
	/** What was switched since the last configure(), so a new variant keeps it. */
	function changes(): Partial<CorpoConfig> {
		const before = resolveCorpoConfig(source);
		const regions = { ...source.regions };
		for (const key of Object.keys(before.regions) as (keyof CorpoRegions)[])
			if (state.regions[key] !== before.regions[key])
				regions[key] = state.regions[key];
		const changed: Partial<CorpoConfig> = { regions };
		for (const key of ["showVersion", "showApiDetails"] as const)
			if (state[key] !== before[key]) changed[key] = state[key];
		return changed;
	}
	return {
		get company() {
			return state.company;
		},
		get variant() {
			return state.variant;
		},
		set variant(variant: CorpoVariant) {
			configure({ ...source, ...changes(), variant });
		},
		get regions() {
			return state.regions;
		},
		get actions() {
			return state.actions;
		},
		get navigation() {
			return state.navigation;
		},
		get footerLinks() {
			return state.footerLinks;
		},
		get showApi() {
			return state.showApi;
		},
		get allowEnvironmentSwitch() {
			return state.allowEnvironmentSwitch;
		},
		get showVersion() {
			return state.showVersion;
		},
		set showVersion(value: boolean) {
			state.showVersion = value;
		},
		get showApiDetails() {
			return state.showApiDetails;
		},
		set showApiDetails(value: boolean) {
			state.showApiDetails = value;
		},
		setRegion(region: keyof CorpoRegions, visible: boolean) {
			state.regions[region] = visible;
		},
		configure,
	};
}
export type CorpoStore = ReturnType<typeof createCorpoStore>;
