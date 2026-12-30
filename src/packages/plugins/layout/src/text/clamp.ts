import type {
	LayoutCursor,
	LayoutLine,
	PreparedTextWithSegments,
} from "@chenglou/pretext";
import type {
	PreparedRichInline,
	RichInlineCursor,
	RichInlineItem,
	RichInlineLine,
} from "@chenglou/pretext/rich-inline";
import type { PretextTextMeasurer } from "./adapter.ts";

/** The lines of a text at this width. A text over `limit` lines ends in "…". */
export function clampLines(
	engine: PretextTextMeasurer,
	prepared: PreparedTextWithSegments,
	maxWidth: number,
	limit: number,
	ellipsisWidth: number,
): LayoutLine[] {
	const lines: LayoutLine[] = [];
	let cursor: LayoutCursor = { segmentIndex: 0, graphemeIndex: 0 };
	while (lines.length < limit) {
		const line = engine.layoutNextLine(prepared, cursor, maxWidth);
		if (!line) return lines;
		const isCut =
			lines.length === limit - 1 &&
			engine.layoutNextLineRange(prepared, line.end, maxWidth) !== null;
		if (isCut) {
			const room = maxWidth - ellipsisWidth;
			const cut = engine.layoutNextLine(prepared, cursor, room) ?? line;
			lines.push({ ...cut, text: `${cut.text.trimEnd()}…` });
			return lines;
		}
		lines.push(line);
		cursor = line.end;
	}
	return lines;
}

/** The same for text with several fonts. `ellipsisFont` is set when "…" has to follow the last line. */
export function clampRichLines(
	engine: PretextTextMeasurer,
	prepared: PreparedRichInline,
	items: RichInlineItem[],
	maxWidth: number,
	limit: number,
): { lines: RichInlineLine[]; ellipsisFont?: string } {
	const lines: RichInlineLine[] = [];
	let cursor: RichInlineCursor | undefined;
	while (lines.length < limit) {
		const line = engine.layoutNextRichInlineLineRange(
			prepared,
			maxWidth,
			cursor,
		);
		if (!line) break;
		const isCut =
			lines.length === limit - 1 &&
			engine.layoutNextRichInlineLineRange(prepared, maxWidth, line.end) !==
				null;
		if (isCut) {
			const ellipsisFont = items[line.fragments.at(-1)!.itemIndex].font;
			const room =
				maxWidth -
				engine.measureNaturalWidth(
					engine.prepareWithSegments("…", ellipsisFont),
				);
			const cut =
				engine.layoutNextRichInlineLineRange(prepared, room, cursor) ?? line;
			lines.push(engine.materializeRichInlineLineRange(prepared, cut));
			return { lines, ellipsisFont };
		}
		lines.push(engine.materializeRichInlineLineRange(prepared, line));
		cursor = line.end;
	}
	return { lines };
}
