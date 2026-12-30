<script lang="ts">
	import type {
		RichInlineItem,
		RichInlineLine,
	} from "@chenglou/pretext/rich-inline";
	import { getTextStore } from "../../context.ts";
	import { clampRichLines } from "../../text/clamp.ts";
	import { resizeWidth } from "../../text/resize.ts";

	let {
		items,
		lineHeight = 20,
		clamping,
		lineCount = $bindable(0),
		naturalWidth = $bindable(0),
		overflow = $bindable(false),
	}: {
		items: RichInlineItem[];
		lineHeight?: number;
		/** The most lines to show. A longer text ends in "…". */
		clamping?: number;
		lineCount?: number;
		naturalWidth?: number;
		overflow?: boolean;
	} = $props();

	// Room for the badge that an unbreakable item is painted as.
	const BADGE_PADDING = 16;

	const textStore = getTextStore();
	const measuredItems = $derived(
		items.map((item) =>
			item.break === "never" ? { extraWidth: BADGE_PADDING, ...item } : item,
		),
	);
	let measuredWidth = $state(0);

	let prepared = $derived.by(() => {
		const _ = textStore.epoch;
		return textStore.ready
			? textStore.engine.prepareRichInline(measuredItems)
			: null;
	});

	$effect(() => {
		if (prepared && textStore.ready) {
			const stats = textStore.engine.measureRichInlineStats(
				prepared,
				Number.POSITIVE_INFINITY,
			);
			naturalWidth = stats.maxLineWidth;
		}
	});

	let layoutResult = $derived.by(() => {
		if (!prepared || !textStore.ready || measuredWidth <= 0) {
			return {
				lines: [] as RichInlineLine[],
				ellipsisFont: undefined,
				lineCount: 0,
				overflow: false,
			};
		}
		const engine = textStore.engine;
		const stats = engine.measureRichInlineStats(prepared, measuredWidth);
		const clamped = clamping !== undefined && stats.lineCount > clamping;
		const { lines, ellipsisFont } = clampRichLines(
			engine,
			prepared,
			measuredItems,
			measuredWidth,
			clamped ? clamping! : stats.lineCount,
		);
		return {
			lines,
			ellipsisFont,
			lineCount: stats.lineCount,
			overflow: clamped,
		};
	});

	$effect(() => {
		lineCount = layoutResult.lineCount;
		overflow = layoutResult.overflow;
	});
</script>

<div
	{@attach resizeWidth((w) => (measuredWidth = w))}
	dir="auto"
	class="rl-rich-text w-full select-text"
	style="line-height: {lineHeight}px;"
>
	{#if !textStore.ready}
		<div class="rl-text-fallback whitespace-pre-wrap">
			{items.map((i) => i.text).join(" ")}
		</div>
	{:else}
		{#each layoutResult.lines as line, i (i)}
			<div
				class="rl-rich-line flex items-center select-text"
				style:height="{lineHeight}px"
			>
				{#each line.fragments as fragment}
					{#if fragment.gapBefore > 0}
						<span
							style="width: {fragment.gapBefore}px;"
							class="shrink-0"
						></span>
					{/if}
					{const itemConfig = $derived(items[fragment.itemIndex])}
					<span
						class={[
							"box-border p-0 text-center whitespace-pre select-text shrink-0",
							itemConfig.break === "never" &&
								"badge badge-primary badge-sm border-0",
						]}
						style:font={itemConfig.font}
						style:letter-spacing="{itemConfig.letterSpacing ?? 0}px"
						style:width="{fragment.occupiedWidth}px"
					>
						{fragment.text}
					</span>
				{/each}
				{#if layoutResult.ellipsisFont && i === layoutResult.lines.length - 1}
					<span class="shrink-0" style:font={layoutResult.ellipsisFont}>…</span>
				{/if}
			</div>
		{/each}
	{/if}
</div>
