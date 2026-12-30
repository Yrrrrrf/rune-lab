import { expect, it } from "vite-plus/test";
import { contrastOf, type Mark, moveMark, pathOf } from "./marks.ts";

const mark = (kind: Mark["kind"], ...points: Mark["points"]): Mark => ({
	id: "a",
	kind,
	color: "#ff0000",
	width: 2,
	points,
});

it("draws a shape between two corners, in any direction", () => {
	expect(pathOf(mark("rectangle", [30, 20], [10, 5]))).toBe("M30 20H10V5H30Z");
	expect(pathOf(mark("ellipse", [30, 20], [10, 0]))).toMatch(/^M10 10a10 10 /);
});

it("ends an arrow at the point, with a head that is never longer than it", () => {
	const path = pathOf(mark("arrow", [0, 0], [4, 0]));
	expect(path).toMatch(/^M0 0L4 0M/);
	const [wingX] = path.split("M")[2].split(" ").map(Number);
	expect(wingX).toBeGreaterThanOrEqual(0);
});

it("starts and ends a freehand line where the pointer did", () => {
	const path = pathOf(mark("pen", [0, 0], [5, 5], [10, 0], [15, 5]));
	expect(path).toMatch(/^M0 0Q.*L15 5$/);
	expect(pathOf(mark("pen", [3, 3], [3, 3]))).toBe("M3 3L3 3");
});

it("moves every point and leaves the original alone", () => {
	const line = mark("line", [0, 0], [10, 10]);
	expect(moveMark(line, 5, -1).points).toEqual([
		[5, -1],
		[15, 9],
	]);
	expect(line.points[0]).toEqual([0, 0]);
});

it("picks a readable color", () => {
	expect(contrastOf("#ffffff")).toBe("#000000");
	expect(contrastOf("#1d4ed8")).toBe("#ffffff");
});
