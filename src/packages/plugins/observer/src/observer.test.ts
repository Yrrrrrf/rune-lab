import { layout } from "rune-lab/layout";
import { RuneProvider } from "rune-lab/ui";
import { createRawSnippet, flushSync, mount, unmount } from "svelte";
import { expect, it } from "vite-plus/test";
import { observer } from "./mod.ts";

const children = createRawSnippet(() => ({
	render: () => "<p>app content</p>",
}));

function render(enabled: string): string {
	const target = document.createElement("div");
	const saved = new Map([["rune-lab.observer:state:enabled", enabled]]);
	const component = mount(RuneProvider, {
		target,
		props: {
			children,
			plugins: [layout, observer],
			config: {
				persistence: {
					get: (key: string) => saved.get(key) ?? null,
					set: (key: string, value: string) => void saved.set(key, value),
					remove: (key: string) => void saved.delete(key),
				},
			},
		},
	});
	flushSync();
	const html = target.innerHTML;
	unmount(component);
	return html;
}

it("takes over the shell when enabled", () => {
	const html = render("true");
	expect(html).toContain("rune-lab.observer");
	expect(html).not.toContain("app content");
});

it("shows the app itself when disabled", () => {
	expect(render("false")).toContain("app content");
});
