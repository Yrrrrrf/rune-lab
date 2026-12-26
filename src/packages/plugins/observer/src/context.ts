import { createAccessor } from "rune-lab/ui";
import type { ObserverState } from "./stores/state.svelte.ts";

export const OBSERVER_PLUGIN_ID = "rune-lab.observer";

export const getStateStore = createAccessor<ObserverState>(
	OBSERVER_PLUGIN_ID,
	"state",
);
