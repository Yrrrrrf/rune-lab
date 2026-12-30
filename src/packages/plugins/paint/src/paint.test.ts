// @vitest-environment jsdom
import { type ComponentProps, flushSync, mount, unmount } from "svelte";
import { afterEach, beforeEach, expect, it, vi } from "vite-plus/test";
import type { Mark } from "./marks.ts";
import Harness from "./PaintHarness.test.svelte";

// The image is 200x100 and shown at half its size.
let mounted: ReturnType<typeof mount> | undefined;
let marks: Mark[] = [];
beforeEach(() => {
	vi.spyOn(HTMLImageElement.prototype, "naturalWidth", "get").mockReturnValue(
		200,
	);
	vi.spyOn(HTMLImageElement.prototype, "naturalHeight", "get").mockReturnValue(
		100,
	);
	// These pointers are not real ones.
	vi.spyOn(Element.prototype, "setPointerCapture").mockReturnValue();
	vi.spyOn(Element.prototype, "getBoundingClientRect").mockReturnValue(
		new DOMRect(0, 0, 100, 50),
	);
});
afterEach(async () => {
	if (mounted) await unmount(mounted);
	document.body.innerHTML = "";
	vi.restoreAllMocks();
});

function render(props: Partial<ComponentProps<typeof Harness>> = {}) {
	mounted = mount(Harness, {
		target: document.body,
		props: { onMarks: (next) => (marks = next), ...props },
	});
	flushSync();
	document.querySelector("img")!.dispatchEvent(new Event("load"));
	flushSync();
}
const button = (label: string) =>
	document.querySelector<HTMLButtonElement>(`button[aria-label="${label}"]`)!;
const click = (label: string) => {
	button(label).click();
	flushSync();
};
const fire = (type: string, x: number, y: number, target?: Element | null) => {
	(target ?? document.querySelector("svg[role=application]")!).dispatchEvent(
		new PointerEvent(type, {
			clientX: x,
			clientY: y,
			bubbles: true,
			isPrimary: true,
		}),
	);
	flushSync();
};
function drag(from: [number, number], to: [number, number], target?: Element) {
	fire("pointerdown", ...from, target);
	fire("pointermove", ...to);
	fire("pointerup", ...to);
}

it("draws in the image's own pixels", () => {
	render();
	click("Arrow");
	click("Blue");
	drag([10, 10], [40, 20]);
	expect(marks).toMatchObject([
		{
			kind: "arrow",
			color: "#3b82f6",
			points: [
				[20, 20],
				[80, 40],
			],
		},
	]);
});

it("ignores a click with a shape tool", () => {
	render();
	click("Rectangle");
	drag([10, 10], [10, 10]);
	expect(marks).toEqual([]);
	expect(button("Undo").disabled).toBe(true);
});

it("undoes, redoes and clears", () => {
	render();
	click("Line");
	drag([0, 0], [50, 0]);
	drag([0, 10], [50, 10]);
	const both = marks;
	click("Undo");
	expect(marks).toHaveLength(1);
	click("Redo");
	expect(marks).toEqual(both);
	click("Clear all");
	expect(marks).toEqual([]);
	click("Undo");
	expect(marks).toEqual(both);
});

it("numbers the steps again when one is deleted", () => {
	render();
	click("Number");
	for (const x of [10, 30, 50]) fire("pointerdown", x, 10);
	const numbers = () =>
		[...document.querySelectorAll("[data-mark] text")].map((text) =>
			text.textContent.trim(),
		);
	expect(numbers()).toEqual(["1", "2", "3"]);
	click("Select and move");
	drag([10, 10], [10, 10], document.querySelector("[data-mark] circle")!);
	click("Delete mark");
	expect(numbers()).toEqual(["1", "2"]);
});

it("moves and recolors the selected mark, one undo each", () => {
	const mark: Mark = {
		id: "a",
		kind: "hide",
		color: "#000000",
		width: 1,
		points: [
			[0, 0],
			[20, 20],
		],
	};
	render({ marks: [mark] });
	click("Select and move");
	drag([5, 5], [15, 5], document.querySelector("[data-mark] path")!);
	expect(marks[0].points).toEqual([
		[20, 0],
		[40, 20],
	]);
	click("Green");
	expect(marks[0].color).toBe("#22c55e");
	click("Undo");
	click("Undo");
	expect(marks).toEqual([mark]);
});

it("writes a text once, and nothing on Escape", () => {
	render();
	click("Text");
	const write = (text: string, key: string) => {
		fire("pointerdown", 10, 10);
		const field = document.querySelector<HTMLInputElement>("input[type=text]")!;
		field.value = text;
		field.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true }));
		flushSync();
	};
	write("Look here", "Enter");
	write("Never mind", "Escape");
	expect(marks.map(({ text }) => text)).toEqual(["Look here"]);
	expect(document.querySelector("input[type=text]")).toBeNull();
});

it("only shows the marks when it is readonly", () => {
	render({
		readonly: true,
		marks: [
			{ id: "a", kind: "step", color: "#000000", width: 1, points: [[5, 5]] },
		],
	});
	expect(document.querySelectorAll("[data-mark]")).toHaveLength(1);
	expect(document.querySelector("[role=toolbar]")).toBeNull();
	fire("pointerdown", 10, 10, document.querySelector("[data-mark]"));
	expect(marks).toHaveLength(1);
});
