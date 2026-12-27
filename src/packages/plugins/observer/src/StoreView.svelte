<script lang="ts">
	import type { SlotSummary } from "rune-lab/core";
	import { inspect } from "./inspect.ts";
	import type { WatchedApp } from "./watched-app.svelte.ts";

	let { app, slot }: { app: WatchedApp; slot: SlotSummary } = $props();

	let open = $state(false);
	const entries = $derived(open ? inspect(app.stores.get(slot.id)) : []);
</script>

<details class="rounded-lg bg-base-100" bind:open>
	<summary class="cursor-pointer p-3 font-mono text-xs">
		<span class="font-semibold">{slot.slotName}</span>
		<span class="opacity-60">{slot.pluginId}</span>
	</summary>
	<dl class="flex flex-col gap-2 px-3 pb-3 font-mono text-xs">
		{#each entries as entry (entry.name)}
			<div>
				<dt class="opacity-60">{entry.name}</dt>
				<dd class="break-words">
					{#key entry.json ?? entry.summary}
						<span class="changed rounded px-1">{entry.summary}</span>
					{/key}
					{#if entry.json}
						<details>
							<summary class="cursor-pointer opacity-60">show</summary>
							<pre class="max-h-64 overflow-auto text-[10px]">{entry.json}</pre>
						</details>
					{/if}
				</dd>
			</div>
		{:else}
			<p class="opacity-60">Nothing to show.</p>
		{/each}
	</dl>
</details>

<style>
	.changed {
		animation: changed 1.2s ease-out;
	}
	@keyframes changed {
		from {
			background: var(--color-warning);
			color: var(--color-warning-content);
		}
	}
</style>
