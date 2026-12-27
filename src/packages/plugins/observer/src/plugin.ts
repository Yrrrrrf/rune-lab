import type { ForgedPlugin, SlotSpec } from "rune-lab/core";
import {
	contribute,
	definePlugin,
	defineSlot,
	rootTakeover,
} from "rune-lab/core";
import { OBSERVER_PLUGIN_ID } from "./context.ts";
import ObserverShell from "./ObserverShell.svelte";
import { observerSettings } from "./settings.ts";
import {
	createObserverStateStore,
	type ObserverConfig,
	type ObserverState,
} from "./stores/state.svelte.ts";

type ObserverSlots = {
	state: SlotSpec<ObserverConfig | undefined, ObserverState>;
};

export const observer: ForgedPlugin<typeof OBSERVER_PLUGIN_ID, ObserverSlots> =
	definePlugin({
		id: OBSERVER_PLUGIN_ID,
		requires: ["rune-lab.layout"],
		slots: {
			state: defineSlot({
				create: (ctx) => createObserverStateStore(ctx),
				persist: true,
			}),
		},
		settings: observerSettings,
		contributions: [
			contribute(rootTakeover, {
				id: OBSERVER_PLUGIN_ID,
				component: ObserverShell,
			}),
		],
	});
