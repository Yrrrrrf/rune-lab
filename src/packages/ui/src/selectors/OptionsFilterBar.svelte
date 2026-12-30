<script lang="ts" generics="T">
	import { getT } from "../provider/context.ts";
	import type { OptionsFilter } from "./options-filter.svelte.ts";

	let {
		filter,
		size,
		input = $bindable(),
		class: className = "",
	}: {
		filter: OptionsFilter<T>;
		size: "xs" | "sm";
		input?: HTMLInputElement | null;
		class?: string;
	} = $props();

	const t = getT();
	const tabs = $derived([
		{ id: "all", label: t("ui.filter.all", "All") },
		...filter.groups,
	]);
</script>

{#if filter.showSearch || filter.groups.length > 0}
	<div class={["flex flex-col gap-1.5", className]}>
		{#if filter.showSearch}
			<input
				bind:this={input}
				bind:value={filter.query}
				type="search"
				placeholder={t("ui.filter.placeholder", "Filter...")}
				aria-label={t("ui.filter.label", "Filter options")}
				class={[
					"input input-bordered w-full",
					size === "xs" ? "input-xs" : "input-sm",
				]}
			/>
		{/if}
		{#if filter.groups.length > 0}
			<div
				role="tablist"
				class={["tabs tabs-box", size === "xs" ? "tabs-xs" : "tabs-sm"]}
			>
				{#each tabs as tab (tab.id)}
					<button
						type="button"
						role="tab"
						aria-selected={filter.activeGroup === tab.id}
						class={["tab", filter.activeGroup === tab.id && "tab-active"]}
						onclick={() => (filter.activeGroup = tab.id)}
					>
						{tab.label}
					</button>
				{/each}
			</div>
		{/if}
	</div>
{/if}
