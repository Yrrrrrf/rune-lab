<script lang="ts">
	import { getLayoutStore, WorkspaceLayout } from "rune-lab/layout";
	import type { Snippet } from "svelte";
	import { getStateStore } from "./context.ts";
	import ContentFrame from "./ContentFrame.svelte";
	import SectionSwitcher from "./SectionSwitcher.svelte";
	import { SECTIONS } from "./sections.ts";
	import { WatchedApp } from "./watched-app.svelte.ts";

	let { children }: { children: Snippet } = $props();

	const observer = getStateStore();
	const layout = getLayoutStore();
	const app = new WatchedApp();
	const section = $derived(SECTIONS[observer.activeSection]);

	// An app that watches itself loads itself in the frame: show the plain app there.
	const isNested = typeof window !== "undefined" && window.self !== window.top;
	if (!isNested && observer.enabled)
		layout.zones.nav = { visible: true, size: 340 };
</script>

{#if isNested || !observer.enabled}
	{@render children()}
{:else}
	<WorkspaceLayout>
		{#snippet workspaceStrip()}
			<SectionSwitcher {observer} />
		{/snippet}
		{#snippet navigationPanel()}
			{const Panel = $derived(section.panel)}
			<div class="flex h-full flex-col gap-2 overflow-y-auto p-3">
				<header class="mb-1">
					<h2 class="font-semibold">{section.label}</h2>
					<p class="text-xs opacity-70">{section.help}</p>
				</header>
				{#if app.status === "connected"}
					<Panel {app} />
				{:else}
					<p class="text-xs opacity-70">No app connected yet.</p>
				{/if}
			</div>
		{/snippet}
		{#snippet content()}
			<ContentFrame {observer} {app} />
		{/snippet}
	</WorkspaceLayout>
{/if}
