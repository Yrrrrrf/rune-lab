import type {
	LayoutCursor,
	LayoutLine,
	PreparedTextWithSegments,
} from "@chenglou/pretext";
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
