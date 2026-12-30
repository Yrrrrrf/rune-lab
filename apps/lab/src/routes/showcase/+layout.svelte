<script lang="ts">
	import "../layout.css";
	import { i18n } from "rune-lab/i18n";
	import { layout } from "rune-lab/layout";
	import { paint } from "rune-lab/paint";
	import { palettes } from "rune-lab/palettes";
	import { RuneProvider, version } from "rune-lab/ui";
	import type { Snippet } from "svelte";

	let { children }: { children: Snippet } = $props();
</script>

<!-- An app of its own, outside the observer: what corpo leaves out is shown here. -->
<RuneProvider
	plugins={[layout, palettes, i18n, paint]}
	config={{ app: { name: "Showcase", version: version() } }}
>
	{@render children()}
</RuneProvider>
