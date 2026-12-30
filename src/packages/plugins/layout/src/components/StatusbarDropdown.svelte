<script lang="ts">
	import type { StatusbarItem } from "./StatusbarOverflow.svelte";

	let { collapsed }: { collapsed: StatusbarItem[] } = $props();
	const id = $props.id();
</script>

<!-- A popover, because the bar around it hides whatever sticks out of it. -->
<button
	type="button"
	popovertarget={id}
	style:anchor-name="--{id}"
	class="btn btn-xs btn-ghost shrink-0 gap-1 px-2"
>
	<span>•••</span>
	<span class="badge badge-xs badge-neutral">{collapsed.length}</span>
</button>
<ul
	{id}
	popover="auto"
	style:position-anchor="--{id}"
	class="dropdown dropdown-top dropdown-end menu w-40 rounded-box bg-base-200 p-2 shadow"
>
	{#each collapsed as item (item.id)}
		<li>
			<button
				type="button"
				popovertarget={id}
				popovertargetaction="hide"
				onclick={item.onClick}
				class="flex w-full items-center gap-2 px-3 py-2 text-start"
			>
				{#if item.icon}<span>{item.icon}</span>{/if}
				<span dir="auto">{item.label}</span>
			</button>
		</li>
	{/each}
</ul>
