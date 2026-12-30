// @vitest-environment jsdom
import { type ComponentProps, flushSync, mount, unmount } from "svelte";
import { afterEach, beforeEach, expect, it, vi } from "vite-plus/test";
import Harness from "./TextHarness.test.svelte";

// Every letter is 10px wide, and every element 100px.
let mounted: ReturnType<typeof mount> | undefined;
let measuredFonts: string[] = [];
beforeEach(() => {
	measuredFonts = [];
	vi.stubGlobal(
		"OffscreenCanvas",
		class {
			getContext() {
				return {
					font: "",
					measureText(text: string) {
						measuredFonts.push(this.font);
						return { width: Array.from(text).length * 10 };
					},
				};
			}
		},
	);
	vi.stubGlobal(
		"ResizeObserver",
		class {
			#report: (entries: unknown[]) => void;
			constructor(report: (entries: unknown[]) => void) {
				this.#report = report;
			}
			observe() {
				this.#report([{ contentRect: { width: 100 } }]);
			}
			disconnect() {}
		},
	);
	vi.stubGlobal("matchMedia", () => ({
		matches: false,
		addEventListener() {},
		removeEventListener() {},
	}));
});
afterEach(async () => {
	if (mounted) await unmount(mounted);
	document.body.innerHTML = "";
	vi.unstubAllGlobals();
});
function render(props: ComponentProps<typeof Harness>) {
	mounted = mount(Harness, { target: document.body, props });
	flushSync();
}
const all = (selector: string) => [
	...document.querySelectorAll<HTMLElement>(selector),
];
const lines = () => all(".rl-text-line").map((line) => line.textContent.trim());

it("paints the font it measured, on lines that can't wrap again", () => {
	render({ text: { content: "one two three", font: "italic 20px Arial" } });
	expect(lines()).toEqual(["one two", "three"]);
	const [box] = all(".rl-text-container");
	expect(box.style.fontFamily).toBe("Arial");
	expect(box.style.fontSize).toBe("20px");
	expect(box.style.lineHeight).toBe("20px");
	expect(all(".rl-text-line")[0].className).toContain("whitespace-pre");
	expect(all(".rl-text-line")[0].style.width).toBe("");
});

it("ends a cut text in … and shows the rest on request", () => {
	render({
		text: { content: "one two three four", clamping: 1, expandable: true },
	});
	expect(lines()).toEqual(["one two…"]);
	all("button")[0].click();
	flushSync();
	expect(lines()).toEqual(["one two", "three four"]);
	expect(all("button")[0].textContent).toContain("Show less");
});

it("leaves a text that fits alone", () => {
	render({ text: { content: "one two", clamping: 1, expandable: true } });
	expect(lines()).toEqual(["one two"]);
	expect(all("button")).toHaveLength(0);
});

it("gives rich lines their height and items their extra width", () => {
	render({
		rich: {
			lineHeight: 30,
			items: [
				{ text: "hi ", font: "16px Arial" },
				{ text: "@me", font: "12px Arial", break: "never", extraWidth: 22 },
			],
		},
	});
	expect(all(".rl-rich-line").map((line) => line.style.height)).toEqual([
		"30px",
	]);
	expect(all(".badge")[0].style.width).toBe("52px");
});

it("ends cut rich text in …, in the font of its last words", () => {
	const items = [
		{ text: "one ", font: "16px Arial" },
		{ text: "two three four", font: "12px Arial" },
	];
	render({ rich: { items, clamping: 1 } });
	const [line] = all(".rl-rich-line");
	expect(line.textContent.replace(/\s+/g, " ").trim()).toMatch(/two ?…$/);
	expect((line.lastElementChild as HTMLElement).style.fontSize).toBe("12px");
});

it("leaves rich text that fits alone", () => {
	render({
		rich: { items: [{ text: "one two", font: "16px Arial" }], clamping: 1 },
	});
	expect(all(".rl-rich-line")[0].textContent).not.toContain("…");
});

it("measures status bar items in the font they are painted in", () => {
	const item = (id: string) => ({ id, label: "abcd" });
	render({ items: [item("a")] });
	expect(all(".dropdown")).toHaveLength(0);
	const { fontSize } = all("button")[0].style;
	expect(measuredFonts.every((font) => font.startsWith(fontSize))).toBe(true);
});

it("moves status bar items that don't fit into the menu", () => {
	render({ items: ["a", "b"].map((id) => ({ id, label: "abcd" })) });
	expect(all("[popover] li")).toHaveLength(2);
	expect(all("[popovertarget]")[0].getAttribute("popovertarget")).toBe(
		all("[popover]")[0].id,
	);
});
