import { flushSync, mount, unmount } from "svelte";
import { expect, it } from "vite-plus/test";
import { portal } from "../attachments/portal.ts";
import Icon from "./Icon.svelte";

function render(name: string): Element {
	const target = document.createElement("div");
	const component = mount(Icon, { target, props: { name } });
	flushSync();
	const node = target.querySelector("[data-icon]")?.cloneNode(true) as Element;
	unmount(component);
	return node;
}

it("draws its own icons without an icon runtime", () => {
	const icon = render("lucide:search");
	expect(icon.tagName).toBe("svg");
	expect(icon.querySelector("path, circle")).not.toBeNull();
});

it("leaves other Iconify names to iconify-icon and prints plain text", () => {
	expect(render("mdi:home").tagName).toBe("ICONIFY-ICON");
	expect(render("⌨️").textContent).toBe("⌨️");
});

it("portal moves the node and removes it on cleanup", () => {
	const node = document.createElement("p");
	const cleanup = portal()(node);
	expect(node.parentElement).toBe(document.body);
	cleanup?.();
	expect(node.isConnected).toBe(false);
});
