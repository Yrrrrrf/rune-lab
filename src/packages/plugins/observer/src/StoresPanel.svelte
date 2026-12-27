<script lang="ts">
	import StoreView from "./StoreView.svelte";
	import type { WatchedApp } from "./watched-app.svelte.ts";

	let { app }: { app: WatchedApp } = $props();
</script>

{#each app.slots as slot (slot.id)}
	<StoreView {app} {slot} />
{/each}
