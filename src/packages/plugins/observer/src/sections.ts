import type { Component } from "svelte";
import ControlsPanel from "./ControlsPanel.svelte";
import PluginsPanel from "./PluginsPanel.svelte";
import StoragePanel from "./StoragePanel.svelte";
import StoresPanel from "./StoresPanel.svelte";
import type { ObserverSection } from "./stores/state.svelte.ts";
import type { WatchedApp } from "./watched-app.svelte.ts";

export const SECTIONS: Record<
	ObserverSection,
	{
		icon: string;
		label: string;
		help: string;
		panel: Component<{ app: WatchedApp }>;
	}
> = {
	plugins: {
		icon: "🧩",
		label: "Plugins",
		help: "What the app is made of.",
		panel: PluginsPanel,
	},
	stores: {
		icon: "📦",
		label: "Stores",
		help: "Live values. A change lights up.",
		panel: StoresPanel,
	},
	controls: {
		icon: "🎛️",
		label: "Controls",
		help: "Change the app from here.",
		panel: ControlsPanel,
	},
	storage: {
		icon: "🗄️",
		label: "Storage",
		help: "What the app saved. Deleting reloads it.",
		panel: StoragePanel,
	},
};
