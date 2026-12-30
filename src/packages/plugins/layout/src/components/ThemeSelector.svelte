<script lang="ts">
	import { getT, ResourceSelector } from "rune-lab/ui";
	import { getThemeStore } from "../context.ts";
	import { themeLabel } from "../theme-presenter.ts";
	import ThemeSwatch from "./ThemeSwatch.svelte";

	const themeStore = getThemeStore();
	const t = getT();
	const label = (name: string) => t(name, themeLabel(name));
</script>

<ResourceSelector
	store={themeStore}
	idKey="name"
	tooltip={label(String(themeStore.current))}
	searchText={({ name }) => `${name} ${label(name)}`}
>
	{#snippet triggerLabel(active: any)}
		<div class="flex items-center gap-2">
			<ThemeSwatch name={active.name} />
		</div>
	{/snippet}

	{#snippet item(theme: any)}
		<button
			type="button"
			class="flex items-center gap-3 w-full"
			aria-current={themeStore.current === theme.name ? "true" : undefined}
			aria-pressed={themeStore.current === theme.name}
			onclick={() => themeStore.set(theme.name)}
		>
			<ThemeSwatch name={theme.name} />
			<span class="flex-grow text-start whitespace-nowrap">
				{label(theme.name)}
			</span>
		</button>
	{/snippet}
</ResourceSelector>
