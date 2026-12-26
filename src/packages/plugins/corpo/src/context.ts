import { createAccessor } from "rune-lab/ui";
import type { CorpoStore } from "./store.svelte.ts";

export const CORPO_PLUGIN_ID = "rune-lab.corpo";

export const getCorpoStore = createAccessor<CorpoStore>(
	CORPO_PLUGIN_ID,
	"corpo",
);
