<script lang="ts" module>
	import type { Snippet } from "svelte";
	import type { SelectorGroup } from "./options-filter.svelte.ts";

	export type { SelectorGroup };

	export interface AppSettingSelectorProps<T> {
		options: T[];
		value: T;
		item: Snippet<[T]>;
		triggerLabel: Snippet<[T]>;
		tooltip?: string;
		direction?: "top" | "bottom" | "left" | "right" | "end" | "auto";
		responsive?: boolean;
		columns?: 1 | 2 | 3 | "auto";
		searchable?: boolean | "auto";
		groups?: SelectorGroup<T>[];
		searchText?: (option: T) => string;
	}
</script>

<script lang="ts" generics="T">
	import DesktopDropdown from "./DesktopDropdown.svelte";
	import MobileModal from "./MobileModal.svelte";

	let {
		options,
		value,
		item,
		triggerLabel,
		tooltip,
		direction = "bottom",
		responsive = true,
		columns = "auto",
		searchable = "auto",
		groups = [],
		searchText,
	}: AppSettingSelectorProps<T> = $props();
</script>

{#if responsive}
	<MobileModal
		{options}
		{value}
		{item}
		{triggerLabel}
		{columns}
		{searchable}
		{groups}
		{searchText}
	/>
{/if}

<div class={responsive ? "hidden md:inline-block" : "inline-block"}>
	<DesktopDropdown
		{options}
		{value}
		{item}
		{triggerLabel}
		{tooltip}
		{direction}
		{columns}
		{searchable}
		{groups}
		{searchText}
	/>
</div>
