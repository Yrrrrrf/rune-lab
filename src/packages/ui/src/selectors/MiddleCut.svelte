<script lang="ts">
	/**
	 * One line of text that loses its middle, not its end, when it doesn't fit:
	 * "https://api.exa…/v2/health". For URLs, paths and ids.
	 * No space between the two halves below: it would become part of the text.
	 */
	let { text, class: className = "" }: { text: string; class?: string } =
		$props();

	const letters = $derived(Array.from(text));
	const tail = $derived(Math.min(12, Math.floor(letters.length / 2)));
	const start = $derived(letters.slice(0, letters.length - tail).join(""));
	const end = $derived(letters.slice(letters.length - tail).join(""));
</script>

<span
	class={["flex w-fit min-w-0 max-w-full", className]}
	title={text}
	dir="ltr"
>
	<span class="truncate whitespace-pre">{start}</span><span
		class="shrink-0 whitespace-pre"
	>
		{end}
	</span>
</span>
