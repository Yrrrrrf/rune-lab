<svelte:options namespace="svg" />

<script lang="ts">
	import { contrastOf, type Mark, pathOf } from "./marks.ts";

	let {
		mark,
		step,
		selected = false,
	}: { mark: Mark; step: number; selected?: boolean } = $props();

	const contrast = $derived(contrastOf(mark.color));
	const fontSize = $derived(mark.width * 5);
	const position = $derived({ x: mark.points[0][0], y: mark.points[0][1] });
</script>

<!-- Only attributes, no classes: the exported image has no stylesheet. -->
<g
	data-mark={mark.id}
	style={
		selected
			? "filter: drop-shadow(0 0 2px var(--color-primary)) drop-shadow(0 0 2px var(--color-primary))"
			: undefined
	}
>
	{#if mark.kind === "text"}
		<text
			{...position}
			font-family="sans-serif"
			font-weight="700"
			font-size={fontSize}
			dominant-baseline="central"
			fill={mark.color}
			stroke={contrast}
			stroke-width={fontSize / 8}
			stroke-linejoin="round"
			paint-order="stroke"
		>
			{mark.text}
		</text>
	{:else if mark.kind === "step"}
		<circle
			cx={position.x}
			cy={position.y}
			r={fontSize * 0.8}
			fill={mark.color}
			stroke={contrast}
			stroke-width={mark.width / 2}
		/>
		<text
			{...position}
			font-family="sans-serif"
			font-weight="700"
			font-size={fontSize}
			text-anchor="middle"
			dominant-baseline="central"
			fill={contrast}
		>
			{step}
		</text>
	{:else if mark.kind === "hide"}
		<path d={pathOf(mark)} fill={mark.color} />
	{:else}
		<!-- A wide invisible line under the visible one, so a thin mark is easy to grab. -->
		<path
			d={pathOf(mark)}
			fill="none"
			stroke="transparent"
			stroke-width={mark.width * 4}
		/>
		<path
			d={pathOf(mark)}
			fill="none"
			stroke={mark.color}
			stroke-width={mark.kind === "highlighter" ? mark.width * 5 : mark.width}
			stroke-opacity={mark.kind === "highlighter" ? 0.4 : 1}
			stroke-linecap="round"
			stroke-linejoin="round"
		/>
	{/if}
</g>
