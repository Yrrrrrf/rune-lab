<script lang="ts">
	import type { WatchedApp } from "./watched-app.svelte.ts";

	let { app }: { app: WatchedApp } = $props();
</script>

{#each app.plugins as plugin (plugin.id)}
	<div class="rounded-lg bg-base-100 p-3">
		<h3 class="font-mono text-xs font-semibold">{plugin.id}</h3>
		{#if plugin.requires.length > 0}
			<p class="mt-1 text-xs opacity-70">
				requires {plugin.requires.join(", ")}
			</p>
		{/if}
		<ul class="mt-2 flex flex-wrap gap-1">
			{#each
				app.slots.filter(
					(slot) => slot.pluginId === plugin.id,
				) as slot (slot.id)
			}
				<li class={["badge badge-sm", slot.persist && "badge-primary"]}>
					{slot.slotName}{slot.persist ? " · saved" : ""}
				</li>
			{/each}
		</ul>
	</div>
{/each}
