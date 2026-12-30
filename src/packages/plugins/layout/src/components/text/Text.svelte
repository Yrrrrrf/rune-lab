<script lang="ts">
	import type { LayoutLine, PrepareOptions } from "@chenglou/pretext";
	import { getT } from "rune-lab/ui";
	import { getTextStore } from "../../context.ts";
	import { clampLines } from "../../text/clamp.ts";
	import { resizeWidth } from "../../text/resize.ts";

	let {
		content,
		font,
		options,
		lineHeight = 20,
		clamping,
		expandable = false,
		lineCount = $bindable(0),
		naturalWidth = $bindable(0),
		overflow = $bindable(false),
	}: {
		content: string;
		font?: string;
		options?: PrepareOptions;
		lineHeight?: number;
		/** The most lines to show. A longer text ends in "…". */
		clamping?: number;
		/** Adds a "Show more" button to a text that `clamping` cuts. */
		expandable?: boolean;
		lineCount?: number;
		naturalWidth?: number;
		overflow?: boolean;
	} = $props();

	const textStore = getTextStore();
	const t = getT();
	let expanded = $state(false);
	let measuredWidth = $state(0);
	const effectiveFont = $derived(font ?? textStore.font);

	let prepared = $derived.by(() => {
		const _ = textStore.epoch;
		return textStore.ready
			? textStore.engine.prepareWithSegments(content, effectiveFont, options)
			: null;
	});

	$effect(() => {
		if (prepared && textStore.ready) {
			naturalWidth = textStore.engine.measureNaturalWidth(prepared);
		}
	});

	// Pure: no prop writes in here. The record carries everything the effect
	// below needs to sync the bindables.
	let layoutResult = $derived.by(() => {
		if (!prepared || !textStore.ready || measuredWidth <= 0) {
			return { lines: [] as LayoutLine[], lineCount: 0, overflow: false };
		}
		const engine = textStore.engine;
		const stats = engine.measureLineStats(prepared, measuredWidth);
		const clamped = clamping !== undefined && stats.lineCount > clamping;
		const lines = clampLines(
			engine,
			prepared,
			measuredWidth,
			clamped && !expanded ? clamping! : stats.lineCount,
			engine.measureNaturalWidth(
				engine.prepareWithSegments("…", effectiveFont, options),
			),
		);
		return { lines, lineCount: stats.lineCount, overflow: clamped };
	});

	// Bindable sync — prop writes belong in effects, not deriveds.
	$effect(() => {
		lineCount = layoutResult.lineCount;
		overflow = layoutResult.overflow;
	});
</script>

<!-- Paints exactly what was measured: same font, spacing and lines, never wrapped again. -->
<div
	{@attach resizeWidth((w) => (measuredWidth = w))}
	dir="auto"
	class="rl-text-container w-full select-text"
	style:font={effectiveFont}
	style:line-height="{lineHeight}px"
	style:letter-spacing="{options?.letterSpacing ?? 0}px"
	style:tab-size="8"
>
	{#if !textStore.ready}
		<div class="rl-text-fallback whitespace-pre-wrap">{content}</div>
	{:else}
		{#each layoutResult.lines as line, i (i)}
			<div
				class="rl-text-line whitespace-pre select-text"
				style:height="{lineHeight}px"
			>
				{line.text}
			</div>
		{/each}
	{/if}
</div>
{#if expandable && layoutResult.overflow}
	<button
		type="button"
		class="btn btn-ghost btn-xs mt-1 -ms-2"
		aria-expanded={expanded}
		onclick={() => (expanded = !expanded)}
	>
		{expanded
			? t("layout.text.show_less", "Show less")
			: t("layout.text.show_more", "Show more")}
	</button>
{/if}
