import { createAccessor } from "rune-lab/ui";
import type { Brush } from "./brush.svelte.ts";

export const PAINT_PLUGIN_ID = "rune-lab.paint";

export const getBrushStore = createAccessor<Brush>(PAINT_PLUGIN_ID, "brush");
