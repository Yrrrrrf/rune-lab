<script lang="ts">
	import { ICONS } from "./icons.ts";

	/**
	 * `name` is one of the inlined icons, any other Iconify name ("set:icon", needs
	 * the app to import "iconify-icon"), or plain text such as an emoji.
	 */
	let { name, class: className = "" }: { name: string; class?: string } =
		$props();

	const body = $derived(ICONS[name]);
</script>

{#if body}
	<svg
		data-icon={name}
		class={["inline-block shrink-0", className]}
		width="1em"
		height="1em"
		viewBox="0 0 24 24"
		aria-hidden="true"
	>
		{@html body}
	</svg>
{:else if name.includes(":")}
	<iconify-icon data-icon={name} icon={name} class={className}></iconify-icon>
{:else}
	<span data-icon={name} class={className}>{name}</span>
{/if}
