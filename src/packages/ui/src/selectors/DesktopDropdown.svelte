<script lang="ts" generics="T">
	import { type Snippet, tick } from "svelte";
	import { portal } from "../attachments/portal.ts";
	import { getT } from "../provider/context.ts";
	import OptionsFilterBar from "./OptionsFilterBar.svelte";
	import {
		OptionsFilter,
		type SelectorGroup,
	} from "./options-filter.svelte.ts";

	let {
		options,
		value,
		item,
		triggerLabel,
		tooltip,
		direction = "bottom",
		columns = "auto",
		searchable = "auto",
		groups = [],
		searchText,
	}: {
		options: T[];
		value: T;
		item: Snippet<[T]>;
		triggerLabel: Snippet<[T]>;
		tooltip?: string;
		direction?: "top" | "bottom" | "left" | "right" | "end" | "auto";
		columns?: 1 | 2 | 3 | "auto";
		searchable?: boolean | "auto";
		groups?: SelectorGroup<T>[];
		searchText?: (option: T) => string;
	} = $props();

	const t = getT();

	let isOpen = $state(false),
		triggerEl = $state<HTMLElement>(),
		panelEl = $state<HTMLElement | null>(null),
		searchInputEl = $state<HTMLInputElement | null>(null);
	let panelStyle = $state("position:fixed;visibility:hidden");
	let tipStyle = $state<string | null>(null);

	const filter = new OptionsFilter<T>(() => ({
		options,
		groups,
		searchable,
		searchText,
	}));

	const gridClass = $derived.by(() => {
		const cols =
			columns === "auto"
				? options.length > 20
					? 3
					: options.length > 8
						? 2
						: 1
				: columns;
		if (cols === 3) return "grid grid-cols-2 sm:grid-cols-3 gap-0.5";
		if (cols === 2) return "grid grid-cols-2 gap-0.5";
		return "flex flex-col gap-0.5";
	});

	// Tooltip is portaled to <body> so no ancestor stacking context can cover it.
	function showTip() {
		if (!tooltip || !triggerEl || isOpen) return;
		const r = triggerEl.getBoundingClientRect();
		tipStyle = `position:fixed; left:${r.left + r.width / 2}px; top:${r.bottom + 6}px; transform:translateX(-50%); z-index:2147483647; pointer-events:none`;
	}
	const hideTip = () => {
		tipStyle = null;
	};

	function positionPanel() {
		if (!triggerEl || !panelEl) return;
		const rect = triggerEl.getBoundingClientRect();
		const panelRect = panelEl.getBoundingClientRect();
		const margin = 8;

		const up =
			direction === "top" ||
			(direction === "auto" &&
				window.innerHeight - rect.bottom < panelRect.height + margin &&
				rect.top > window.innerHeight - rect.bottom);

		const isRtl = getComputedStyle(triggerEl).direction === "rtl";
		const alignRight = (direction === "end") !== isRtl;
		let left = alignRight ? rect.right - panelRect.width : rect.left;
		if (left + panelRect.width > window.innerWidth - margin) {
			left = window.innerWidth - panelRect.width - margin;
		}
		if (left < margin) left = margin;

		const vertical = up
			? `bottom:${Math.max(margin, window.innerHeight - rect.top + 4)}px`
			: `top:${Math.max(margin, rect.bottom + 4)}px`;

		panelStyle = `position:fixed; left:${left}px; min-width:${rect.width}px; max-width:calc(100vw - ${margin * 2}px); z-index:9999; ${vertical}`;
	}

	async function open() {
		if (!triggerEl) return;
		if (isOpen) {
			close();
			return;
		}
		tipStyle = null;
		filter.reset();
		panelStyle = "position:fixed; visibility:hidden; z-index:9999";
		isOpen = true;
		await tick();
		positionPanel();
		await tick(); // a hidden input cannot take focus
		searchInputEl?.focus();
	}

	const close = () => {
		isOpen = false;
		filter.reset();
	};
	const onOutside = (e: MouseEvent) => {
		if (
			!triggerEl?.contains(e.target as Node) &&
			!panelEl?.contains(e.target as Node)
		)
			close();
	};
	const onKey = (e: KeyboardEvent) => {
		if (e.key === "Escape") close();
	};

	$effect(() => {
		if (isOpen) {
			document.addEventListener("click", onOutside);
			document.addEventListener("keydown", onKey);
			window.addEventListener("resize", positionPanel);
		}
		return () => {
			document.removeEventListener("click", onOutside);
			document.removeEventListener("keydown", onKey);
			window.removeEventListener("resize", positionPanel);
		};
	});
</script>

<div
	bind:this={triggerEl}
	class="relative inline-block"
	role="presentation"
	onmouseenter={showTip}
	onmouseleave={hideTip}
>
	<button
		type="button"
		aria-haspopup="listbox"
		aria-expanded={isOpen}
		aria-label={tooltip}
		onclick={open}
		onfocus={showTip}
		onblur={hideTip}
		class="btn btn-ghost btn-sm m-1"
	>
		<span class="flex items-center gap-2">{@render triggerLabel(value)}</span>
	</button>
</div>
{#if tipStyle && tooltip}
	<div
		{@attach portal()}
		role="tooltip"
		style={tipStyle}
		class="rounded bg-neutral text-neutral-content text-xs px-2 py-1 shadow-lg whitespace-nowrap"
	>
		{tooltip}
	</div>
{/if}
{#if isOpen}
	<div
		bind:this={panelEl}
		{@attach portal()}
		style={panelStyle}
		class="bg-base-100 rounded-box shadow-xl border border-base-200 p-2 flex flex-col gap-2"
	>
		<OptionsFilterBar {filter} size="xs" bind:input={searchInputEl} />
		<ul
			role="listbox"
			class="menu p-0 w-full max-h-96 overflow-y-auto {gridClass}"
		>
			{#each filter.matches as option}
				<li
					role="option"
					aria-selected={value === option}
					class={value === option ? "bg-base-200 rounded-btn font-medium" : ""}
				>
					<div
						role="presentation"
						onclick={close}
						onkeydown={(e) => e.key === "Enter" && close()}
						tabindex="-1"
						class="w-full"
					>
						{@render item(option)}
					</div>
				</li>
			{:else}
				<li
					class="col-span-full text-xs opacity-60 px-2 py-3 text-center pointer-events-none"
				>
					{t("ui.filter.no_matches", "No matches")}
				</li>
			{/each}
		</ul>
	</div>
{/if}
