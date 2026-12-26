import { createAccessor } from "rune-lab/ui";
import type { CommandStore } from "./commands/store.svelte.ts";
import type { ToastStore } from "./notifications/store.svelte.ts";
import type { PaletteRegistryStore } from "./registry/registry.svelte.ts";
import type { ShortcutStore } from "./shortcuts/store.svelte.ts";

export const PALETTES_PLUGIN_ID = "rune-lab.palettes";

export const getCommandStore = createAccessor<CommandStore>(
	PALETTES_PLUGIN_ID,
	"command",
);
export const getShortcutStore = createAccessor<ShortcutStore>(
	PALETTES_PLUGIN_ID,
	"shortcut",
);
export const getToastStore = createAccessor<ToastStore>(
	PALETTES_PLUGIN_ID,
	"toast",
);
export const getRegistryStore = createAccessor<PaletteRegistryStore>(
	PALETTES_PLUGIN_ID,
	"registry",
);
