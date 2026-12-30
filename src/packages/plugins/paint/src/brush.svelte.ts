import type { SlotContext } from "rune-lab/core";
import { MARK_KINDS, type MarkKind } from "./marks.ts";

export type Tool = "select" | MarkKind;
export const TOOLS: readonly Tool[] = ["select", ...MARK_KINDS];

/** Line widths, as a share of the image's longest side. */
export const SIZES = {
	small: 1 / 300,
	medium: 1 / 150,
	large: 1 / 75,
} as const;
export type Size = keyof typeof SIZES;

/** What the next mark looks like. Shared by every image, and saved. */
export interface Brush {
	tool: Tool;
	/** "#rrggbb" */
	color: string;
	size: Size;
}

export function createBrushStore({ persistence }: SlotContext<unknown>): Brush {
	const savedColor = persistence.get("color");
	const savedSize = persistence.get("size");
	let tool = $state<Tool>(
		TOOLS.find((id) => id === persistence.get("tool")) ?? "pen",
	);
	let color = $state(
		typeof savedColor === "string" && /^#[\da-f]{6}$/i.test(savedColor)
			? savedColor
			: "#ef4444",
	);
	let size = $state<Size>(
		typeof savedSize === "string" && savedSize in SIZES
			? (savedSize as Size)
			: "medium",
	);
	return {
		get tool() {
			return tool;
		},
		set tool(value) {
			tool = value;
			persistence.set("tool", value);
		},
		get color() {
			return color;
		},
		set color(value) {
			color = value;
			persistence.set("color", value);
		},
		get size() {
			return size;
		},
		set size(value) {
			size = value;
			persistence.set("size", value);
		},
	};
}
