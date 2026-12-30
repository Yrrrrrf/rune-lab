import type { ForgedPlugin, SlotSpec } from "rune-lab/core";
import { definePlugin, defineSlot } from "rune-lab/core";
import { type Brush, createBrushStore } from "./brush.svelte.ts";
import { PAINT_PLUGIN_ID } from "./context.ts";

type PaintSlots = { brush: SlotSpec<unknown, Brush> };

export const paint: ForgedPlugin<typeof PAINT_PLUGIN_ID, PaintSlots> =
	definePlugin({
		id: PAINT_PLUGIN_ID,
		slots: {
			brush: defineSlot({
				create: (ctx) => createBrushStore(ctx),
				persist: true,
			}),
		},
	});
