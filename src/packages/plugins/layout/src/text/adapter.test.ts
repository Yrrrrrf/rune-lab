import { beforeEach, expect, it, vi } from "vite-plus/test";

const layoutNextLine = vi.hoisted(() => vi.fn());
const layoutNextLineRange = vi.hoisted(() => vi.fn());

vi.mock("@chenglou/pretext", () => ({ layoutNextLine, layoutNextLineRange }));
vi.mock("@chenglou/pretext/rich-inline", () => ({}));

import { PretextTextMeasurer } from "./adapter.ts";

const prepared = {} as Parameters<PretextTextMeasurer["layoutNextLine"]>[0];
const start = { segmentIndex: 2, graphemeIndex: 1 };

beforeEach(() => vi.clearAllMocks());

// pretext 1.0 moved `start` after `maxWidth`; our own signature did not change.
it("passes the width before the cursor to pretext", () => {
	const engine = new PretextTextMeasurer();
	engine.layoutNextLine(prepared, start, 320);
	engine.layoutNextLineRange(prepared, start, 320);

	expect(layoutNextLine).toHaveBeenCalledWith(prepared, 320, start);
	expect(layoutNextLineRange).toHaveBeenCalledWith(prepared, 320, start);
});
