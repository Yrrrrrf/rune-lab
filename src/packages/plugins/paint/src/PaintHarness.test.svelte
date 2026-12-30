<script lang="ts">
	import type { ComponentProps } from "svelte";
	import { createInMemoryDriver } from "rune-lab/core";
	import { RuneProvider } from "rune-lab/ui";
	import type { Mark } from "./marks.ts";
	import Paint from "./Paint.svelte";
	import { paint } from "./plugin.ts";

	let {
		marks: initial = [],
		onMarks,
		...props
	}: Partial<ComponentProps<typeof Paint>> & {
		onMarks: (marks: Mark[]) => void;
	} = $props();
	// svelte-ignore state_referenced_locally
	let marks = $state.raw(initial);
	$effect(() => onMarks(marks));
</script>

<RuneProvider
	plugins={[paint]}
	config={{ persistence: createInMemoryDriver() }}
>
	<Paint src="/a.png" alt="A" bind:marks {...props} />
</RuneProvider>
