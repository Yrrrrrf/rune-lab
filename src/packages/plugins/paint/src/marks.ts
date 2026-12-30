export type Point = readonly [x: number, y: number];

export const MARK_KINDS = [
	"pen",
	"highlighter",
	"line",
	"arrow",
	"rectangle",
	"ellipse",
	"text",
	"step",
	"hide",
] as const;
export type MarkKind = (typeof MARK_KINDS)[number];

/** Plain data, in the image's own pixels: it can be saved, and fits the image at any size. */
export interface Mark {
	id: string;
	kind: MarkKind;
	color: string;
	/** Line width. Text and numbers are sized from it. */
	width: number;
	/** pen, highlighter: the whole line. text, step: one point. Others: two corners or ends. */
	points: readonly Point[];
	text?: string;
}

export const isFreehand = (kind: MarkKind): boolean =>
	kind === "pen" || kind === "highlighter";

export const newId = (): string => Math.random().toString(36).slice(2, 12);

/** The SVG path of a mark that is drawn as one. */
export function pathOf({ kind, points, width }: Mark): string {
	const [ax, ay] = points[0];
	const [bx, by] = points.at(-1)!;
	switch (kind) {
		case "pen":
		case "highlighter": {
			// Curves through the middle of each pair of points, so a fast stroke has no corners.
			const middle = points.slice(1, -1).map(([x, y], i) => {
				const [nextX, nextY] = points[i + 2];
				return `Q${x} ${y} ${(x + nextX) / 2} ${(y + nextY) / 2}`;
			});
			return `M${ax} ${ay}${middle.join("")}L${bx} ${by}`;
		}
		case "arrow": {
			const angle = Math.atan2(by - ay, bx - ax);
			const length = Math.min(width * 5, Math.hypot(bx - ax, by - ay));
			const wing = (turn: number) =>
				`${bx - length * Math.cos(angle + turn)} ${by - length * Math.sin(angle + turn)}`;
			return `M${ax} ${ay}L${bx} ${by}M${wing(0.5)}L${bx} ${by}L${wing(-0.5)}`;
		}
		case "rectangle":
		case "hide":
			return `M${ax} ${ay}H${bx}V${by}H${ax}Z`;
		case "ellipse": {
			const rx = Math.abs(bx - ax) / 2;
			const ry = Math.abs(by - ay) / 2;
			const x = Math.min(ax, bx);
			const y = (ay + by) / 2;
			return `M${x} ${y}a${rx} ${ry} 0 1 0 ${rx * 2} 0a${rx} ${ry} 0 1 0 ${-rx * 2} 0Z`;
		}
		default:
			return `M${ax} ${ay}L${bx} ${by}`;
	}
}

export const moveMark = (mark: Mark, dx: number, dy: number): Mark => ({
	...mark,
	points: mark.points.map(([x, y]) => [x + dx, y + dy] as const),
});

/** Black or white, whichever is readable on the color. */
export function contrastOf(color: string): string {
	const [r, g, b] = [1, 3, 5].map((i) =>
		Number.parseInt(color.slice(i, i + 2), 16),
	);
	return r * 0.299 + g * 0.587 + b * 0.114 > 150 ? "#000000" : "#ffffff";
}
