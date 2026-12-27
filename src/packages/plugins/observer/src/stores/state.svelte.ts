import type { SlotContext } from "rune-lab/core";

export const OBSERVER_SECTIONS = [
	"plugins",
	"stores",
	"controls",
	"storage",
] as const;
export type ObserverSection = (typeof OBSERVER_SECTIONS)[number];

export interface ObserverConfig {
	/** The page to watch, on this origin. Default: the current page. */
	target?: string;
}

export interface ObserverState {
	/** The configured page, if there is one. */
	readonly target: string | undefined;
	enabled: boolean;
	targetUrl: string;
	activeSection: ObserverSection;
}

function currentRoute(): string {
	if (typeof location === "undefined") return "/";
	return location.pathname + location.search;
}

export function createObserverStateStore({
	config,
	persistence,
}: SlotContext<ObserverConfig | undefined>): ObserverState {
	const saved = persistence.get("activeSection");
	let enabled = $state(persistence.get("enabled") !== "false");
	let activeSection = $state<ObserverSection>(
		OBSERVER_SECTIONS.find((id) => id === saved) ?? "plugins",
	);
	// Not saved: every load starts from the configured page.
	let targetUrl = $state(config?.target ?? currentRoute());

	return {
		target: config?.target,
		get enabled() {
			return enabled;
		},
		set enabled(value: boolean) {
			enabled = value;
			persistence.set("enabled", String(value));
		},
		get targetUrl() {
			return targetUrl;
		},
		set targetUrl(value: string) {
			targetUrl = value;
		},
		get activeSection() {
			return activeSection;
		},
		set activeSection(value: ObserverSection) {
			activeSection = value;
			persistence.set("activeSection", value);
		},
	};
}
