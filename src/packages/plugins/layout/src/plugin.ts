import type { ConfigStore, ForgedPlugin, SlotSpec } from "rune-lab/core";
import { definePlugin, defineSlot } from "rune-lab/core";
import { LAYOUT_PLUGIN_ID } from "./context.ts";
import { layoutSettings } from "./settings.ts";
import { createLayoutStore, type LayoutStore } from "./stores/layout.svelte.ts";
import { createTextStore, type TextStoreFacade } from "./stores/text.svelte.ts";
import { createThemeStore, type Theme } from "./stores/theme.svelte.ts";

type LayoutSlots = {
	layout: SlotSpec<unknown, LayoutStore>;
	text: SlotSpec<unknown, TextStoreFacade>;
	theme: SlotSpec<unknown, ConfigStore<Theme, "name">>;
};

export const layout: ForgedPlugin<typeof LAYOUT_PLUGIN_ID, LayoutSlots> =
	definePlugin({
		id: LAYOUT_PLUGIN_ID,
		slots: {
			layout: defineSlot({
				create: (ctx) => createLayoutStore(ctx),
			}),
			text: defineSlot({
				create: (ctx) => createTextStore(ctx),
				dependsOn: ["theme"],
			}),
			theme: defineSlot({
				create: (ctx) => createThemeStore(ctx),
				persist: true,
			}),
		},
		settings: layoutSettings,
	});
