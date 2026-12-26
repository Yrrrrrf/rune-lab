<script lang="ts">
	import type { Snippet } from "svelte";
	import type { WorkspaceItem } from "../types.ts";

	interface Props {
		items: WorkspaceItem[];
		globalActions?: Snippet;
		activeId?: string | null;
		onSelect?: (id: string, item: WorkspaceItem) => void;
	}

	let { items = [], globalActions, activeId, onSelect }: Props = $props();

	function handleWorkspaceClick(item: WorkspaceItem) {
		onSelect?.(item.id, item);
		item.onClick?.();
	}
</script>

<div class="flex flex-col gap-2 w-full items-center">
	{#each items as item}
		<div class="relative group flex items-center justify-center w-full">
			<!-- Discord-style active indicator -->
			<div
				class={[
					"absolute left-0 w-1 bg-base-content rounded-r-full transition-all duration-200",
					activeId === item.id ? "h-10 opacity-100" : "h-2 opacity-0",
				]}
			></div>

			<button
				type="button"
				onclick={() => handleWorkspaceClick(item)}
				class={[
					"w-12 h-12 flex items-center justify-center rounded-[24px] hover:rounded-[16px] transition-all duration-200 bg-base-100 group-hover:bg-primary group-hover:text-primary-content shadow-sm overflow-hidden",
					activeId === item.id &&
						"rounded-[16px] bg-primary text-primary-content",
				]}
				title={item.label}
			>
				{#if item.icon.startsWith("http") || item.icon.startsWith("/")}
					<img
						src={item.icon}
						alt={item.label}
						class="w-full h-full object-cover"
					/>
				{:else}
					<span class="text-xl">{item.icon}</span>
				{/if}

				{#if item.badge}
					<span
						class="absolute -top-1 -right-1 badge badge-error badge-xs border-none text-[10px] font-bold p-1"
					>
						{item.badge}
					</span>
				{/if}
			</button>
		</div>
	{/each}

	<div class="divider px-4 my-1 opacity-10"></div>

	{#if globalActions}
		<div class="flex flex-col gap-2 w-full items-center mt-auto pb-4">
			{@render globalActions()}
		</div>
	{/if}
</div>
