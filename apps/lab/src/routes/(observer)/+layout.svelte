<script lang="ts">
	import "../layout.css";
	import { namespaced } from "rune-lab/core";
	import { layout } from "rune-lab/layout";
	import { observer } from "rune-lab/observer";
	import { localStorageDriver, RuneProvider, version } from "rune-lab/ui";
	import type { Snippet } from "svelte";
	import faviconUrl from "../../lib/assets/img/rune.png";

	let { children }: { children: Snippet } = $props();
</script>

<!-- Lab watches the corpo app. Its server serves corpo under /corpo, see watch-app.ts -->
<RuneProvider
	plugins={[layout, observer]}
	config={{
		// Both apps share localStorage, so lab keeps its keys apart.
		persistence: namespaced(localStorageDriver, "lab:"),
		pluginConfig: { "rune-lab.observer": { state: { target: "/corpo/" } } },
		app: {
			name: "Rune Lab",
			version: version(),
			description: "Watches corpo, the example app",
			author: "Yrrrrrf",
			icon: faviconUrl,
		},
	}}
>
	{@render children()}
</RuneProvider>
