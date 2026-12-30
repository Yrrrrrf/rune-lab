<script lang="ts">
	import { getT, sectionLabel, SettingsFields } from "rune-lab/ui";
	import type { WatchedApp } from "./watched-app.svelte.ts";

	let { app }: { app: WatchedApp } = $props();

	const t = getT();

	// A custom field is a component of the watched app's own Svelte, so it cannot be mounted here.
	const sections = $derived(
		app.plugins.flatMap(({ id, settings }) => {
			const fields = settings?.fields.filter((f) => f.type !== "custom") ?? [];
			return settings && fields.length > 0
				? [{ ...settings, fields, pluginId: id }]
				: [];
		}),
	);
</script>

{#each sections as section (section.pluginId)}
	<section class="rounded-lg bg-base-100 p-3">
		<h3 class="mb-2 text-xs font-semibold">{sectionLabel(t, section)}</h3>
		<SettingsFields fields={section.fields} {section} stores={app.stores} />
	</section>
{/each}
