<script lang="ts">
	import type { WatchedApp } from "./watched-app.svelte.ts";

	let { app }: { app: WatchedApp } = $props();
</script>

{#each app.saved as { key, value } (key)}
	<div class="flex items-start gap-2 rounded-lg bg-base-100 p-3">
		<div class="min-w-0 flex-1 font-mono text-xs">
			<div class="break-words font-semibold">{key}</div>
			<div class="break-words opacity-70">{value}</div>
		</div>
		<button
			type="button"
			class="btn btn-ghost btn-xs"
			aria-label="Delete {key}"
			onclick={() => app.forget([key])}
		>
			✕
		</button>
	</div>
{:else}
	<p class="text-xs opacity-70">This app has not saved anything.</p>
{/each}
{#if app.saved.length > 0}
	<button
		type="button"
		class="btn btn-sm"
		onclick={() => app.forget(app.saved.map(({ key }) => key))}
	>
		Delete all
	</button>
{/if}
