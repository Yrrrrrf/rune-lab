<script lang="ts" module>
	export interface StatusbarItem {
		id: string;
		label: string;
		icon?: string;
		onClick?: () => void;
	}
</script>

<script lang="ts">
	import { getKernel, useCell } from "rune-lab/ui";
	import { statusbar } from "../contributions.ts";
	import { getTextStore } from "../context.ts";
	import { resizeWidth } from "../text/resize.ts";
	import StatusbarDropdown from "./StatusbarDropdown.svelte";

	let { items: propsItems }: { items?: StatusbarItem[] } = $props();
	const textStore = getTextStore();
	const kernel = getKernel();
	const contributions = useCell(kernel, "contributions");

	const items = $derived(
		propsItems ??
			((contributions.current.get(statusbar) ?? []) as StatusbarItem[]),
	);

	let containerEl = $state<HTMLElement>(),
		containerWidth = $state(0);

	// What the classes below take, in px: the button's sides (btn-xs), the space
	// between two buttons and beside an icon (gap-2), and the "•••" button.
	const SIDES = 16;
	const GAP = 8;
	const MORE = 72;

	// Measured and painted with the same fonts.
	const family = $derived.by(() => {
		const _ = textStore.epoch;
		return containerEl ? getComputedStyle(containerEl).fontFamily : "monospace";
	});
	const labelFont = $derived(`11px ${family}`);
	const iconFont = $derived(`14px ${family}`);

	const widths = $derived.by(() => {
		const _ = textStore.epoch;
		if (!textStore.ready) return [];
		const { engine } = textStore;
		const measure = (text: string, font: string) =>
			engine.measureNaturalWidth(engine.prepareWithSegments(text, font));
		return items.map(
			({ label, icon }) =>
				SIDES +
				measure(label, labelFont) +
				(icon ? measure(icon, iconFont) + GAP : 0),
		);
	});

	const layoutGroups = $derived.by(() => {
		const all = { visible: items, collapsed: [] as StatusbarItem[] };
		if (containerWidth <= 0 || !textStore.ready) return all;
		// Where each button ends.
		let end = -GAP;
		const ends = widths.map((width) => (end += GAP + width));
		if (end <= containerWidth) return all;
		const count = ends.filter((e) => e <= containerWidth - MORE).length;
		return { visible: items.slice(0, count), collapsed: items.slice(count) };
	});
</script>

<div
	bind:this={containerEl}
	{@attach resizeWidth((w) => (containerWidth = w))}
	class="flex items-center justify-between w-full h-full text-xs text-base-content/75 font-mono select-none"
>
	<div class="flex items-center gap-2 overflow-hidden">
		{#each layoutGroups.visible as item (item.id)}
			<button
				type="button"
				onclick={item.onClick}
				class="btn btn-ghost btn-xs gap-2 border-0 px-2 whitespace-nowrap"
				style:font={labelFont}
			>
				{#if item.icon}<span style:font={iconFont}>{item.icon}</span>{/if}
				<span dir="auto">{item.label}</span>
			</button>
		{/each}
	</div>
	{#if layoutGroups.collapsed.length > 0}
		<StatusbarDropdown collapsed={layoutGroups.collapsed} />
	{/if}
</div>
