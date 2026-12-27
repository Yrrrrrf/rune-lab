<script lang="ts">
	import { SECTIONS } from "./sections.ts";
	import {
		OBSERVER_SECTIONS,
		type ObserverState,
	} from "./stores/state.svelte.ts";

	let { observer }: { observer: ObserverState } = $props();
</script>

<span class="text-xl" title="Rune Lab Observer">🔬</span>
{#each OBSERVER_SECTIONS as id (id)}
	<button
		type="button"
		class={[
			"btn btn-square btn-sm",
			observer.activeSection === id ? "btn-primary" : "btn-ghost",
		]}
		title={SECTIONS[id].label}
		aria-label={SECTIONS[id].label}
		aria-pressed={observer.activeSection === id}
		onclick={() => (observer.activeSection = id)}
	>
		{SECTIONS[id].icon}
	</button>
{/each}
