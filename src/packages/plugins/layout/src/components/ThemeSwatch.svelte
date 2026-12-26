<script lang="ts">
	// `data-theme={name}` is an attribute binding, safe for Tailwind's literal
	// class scanner. Never interpolate a color into a class string instead
	// (`class={`bg-${color}`}`) — that generates nothing.
	let { name }: { name: string } = $props();
</script>

{#if name === "system"}
	<span class="text-lg" aria-hidden="true">🖥️</span>
{:else}
	<!-- 4x2 grid: Row 1 = dominant page surfaces & text; Row 2 = brand/button accents.
       data-theme sits on each chip (not the wrapper) so gaps and hover highlights
       always follow the currently active theme. -->
	<div class="grid grid-cols-4 gap-0.5 shrink-0" aria-hidden="true">
		<span
			data-theme={name}
			class="bg-base-100 ring-1 ring-inset ring-base-content/20 size-2 rounded-xs"
		></span>
		<span
			data-theme={name}
			class="bg-base-200 ring-1 ring-inset ring-base-content/20 size-2 rounded-xs"
		></span>
		<span
			data-theme={name}
			class="bg-base-300 ring-1 ring-inset ring-base-content/20 size-2 rounded-xs"
		></span>
		<span data-theme={name} class="bg-base-content size-2 rounded-xs"></span>
		<span data-theme={name} class="bg-primary size-2 rounded-xs"></span>
		<span data-theme={name} class="bg-secondary size-2 rounded-xs"></span>
		<span data-theme={name} class="bg-accent size-2 rounded-xs"></span>
		<span data-theme={name} class="bg-neutral size-2 rounded-xs"></span>
	</div>
{/if}
