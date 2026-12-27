<script lang="ts">
	import type { ComponentProps } from "svelte";
	import { createInMemoryDriver } from "rune-lab/core";
	import { RuneProvider } from "rune-lab/ui";
	import { layout } from "../../plugin.ts";
	import StatusbarOverflow from "../StatusbarOverflow.svelte";
	import RichText from "./RichText.svelte";
	import Text from "./Text.svelte";

	let {
		text,
		rich,
		items,
	}: {
		text?: ComponentProps<typeof Text>;
		rich?: ComponentProps<typeof RichText>;
		items?: ComponentProps<typeof StatusbarOverflow>["items"];
	} = $props();
</script>

<RuneProvider
	plugins={[layout]}
	config={{ persistence: createInMemoryDriver() }}
>
	{#if text}<Text {...text} />{/if}
	{#if rich}<RichText {...rich} />{/if}
	{#if items}<StatusbarOverflow {items} />{/if}
</RuneProvider>
