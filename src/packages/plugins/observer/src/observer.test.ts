import { createInMemoryDriver, createKernel } from "rune-lab/core";
import { layout } from "rune-lab/layout";
import { RuneProvider } from "rune-lab/ui";
import { createRawSnippet, flushSync, mount, unmount } from "svelte";
import { afterEach, expect, it, vi } from "vite-plus/test";
import { observer } from "./mod.ts";

const children = createRawSnippet(() => ({
	render: () => "<p>app content</p>",
}));

let cleanup = () => {};
afterEach(() => {
	cleanup();
	vi.useRealTimers();
});

function render(saved: Record<string, string> = {}) {
	const target = document.createElement("div");
	document.body.append(target);
	const persistence = createInMemoryDriver();
	for (const [key, value] of Object.entries(saved))
		persistence.set(`rune-lab.observer:state:${key}`, value);
	const component = mount(RuneProvider, {
		target,
		props: {
			children,
			plugins: [layout, observer],
			config: {
				persistence,
				pluginConfig: { "rune-lab.observer": { state: { target: "/app/" } } },
			},
		},
	});
	cleanup = () => {
		void unmount(component);
		target.remove();
	};
	flushSync();
	return target;
}

/** Puts a running app in the observer's frame. */
function connect(target: HTMLElement) {
	const app = createKernel([layout], { persistence: createInMemoryDriver() });
	const frame = target.querySelector("iframe")!;
	Object.assign(frame.contentWindow!, { __rune_kernel__: app });
	vi.advanceTimersByTime(500);
	flushSync();
	return app.stores.get("rl:rune-lab.layout:theme") as {
		current: string;
		addItems(items: { name: string }[]): void;
	};
}

it("shows the app itself when disabled", () => {
	expect(render({ enabled: "false" }).textContent).toContain("app content");
});

it("opens the configured page and lists that app's plugins", () => {
	vi.useFakeTimers();
	const target = render();
	expect(target.querySelector("iframe")?.getAttribute("src")).toBe("/app/");
	expect(target.textContent).toContain("No app connected yet");
	connect(target);
	expect(target.querySelector("[role=status]")?.textContent).toContain(
		"connected",
	);
	expect(target.textContent).toContain("rune-lab.layout");
	expect(target.textContent).not.toContain("rune-lab.observer");
});

it("shows store values as they change", () => {
	vi.useFakeTimers();
	const target = render({ activeSection: "stores" });
	const theme = connect(target);
	const details = [...target.querySelectorAll("details")].find((d) =>
		d.querySelector("summary")?.textContent?.startsWith("theme"),
	)!;
	details.open = true;
	details.dispatchEvent(new Event("toggle"));
	flushSync();
	theme.addItems([{ name: "dracula" }]);
	theme.current = "dracula";
	vi.advanceTimersByTime(500);
	flushSync();
	expect(details.textContent).toContain('"dracula"');
});

it("controls the app through the settings of its plugins", () => {
	vi.useFakeTimers();
	const target = render({ activeSection: "controls" });
	const theme = connect(target);
	theme.addItems([{ name: "dracula" }]);
	vi.advanceTimersByTime(500);
	flushSync();
	const select = target.querySelector<HTMLSelectElement>(
		"select[id='rune-lab.layout.theme']",
	)!;
	select.value = "dracula";
	select.dispatchEvent(new Event("change", { bubbles: true }));
	expect(theme.current).toBe("dracula");
});

it("does not call its own app the watched app", () => {
	vi.useFakeTimers();
	const target = render();
	const itself = createKernel([layout, observer], {
		persistence: createInMemoryDriver(),
		pluginConfig: { "rune-lab.observer": { state: { target: "/app/" } } },
	});
	const frame = target.querySelector("iframe")!;
	Object.defineProperty(frame, "contentWindow", {
		value: {
			__rune_kernel__: itself,
			location: new URL("http://localhost/app"),
		},
	});
	vi.advanceTimersByTime(500);
	flushSync();
	expect(target.querySelector("[role=status]")?.textContent).toContain(
		"missing",
	);
	expect(target.textContent).toContain("There is no app at this address");
});
