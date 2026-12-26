import type { ConfigStore } from "rune-lab/core";
import { createAccessor } from "rune-lab/ui";
import type { LayoutStore } from "./stores/layout.svelte.ts";
import type { TextStoreFacade } from "./stores/text.svelte.ts";
import type { Theme } from "./stores/theme.svelte.ts";

export const LAYOUT_PLUGIN_ID = "rune-lab.layout";

export const getLayoutStore = createAccessor<LayoutStore>(
	LAYOUT_PLUGIN_ID,
	"layout",
);
export const getTextStore = createAccessor<TextStoreFacade>(
	LAYOUT_PLUGIN_ID,
	"text",
);
export const getThemeStore = createAccessor<ConfigStore<Theme, "name">>(
	LAYOUT_PLUGIN_ID,
	"theme",
);
