<script lang="ts">
	import { untrack } from "svelte";
	import type { ObserverState } from "./stores/state.svelte.ts";
	import type { WatchedApp, WatchStatus } from "./watched-app.svelte.ts";

	let { observer, app }: { observer: ObserverState; app: WatchedApp } =
		$props();

	const STATUS: Record<WatchStatus, { badge: string; help?: string }> = {
		loading: { badge: "badge-ghost" },
		connected: { badge: "badge-success" },
		missing: {
			badge: "badge-error",
			help: "There is no app at this address: it shows the observer's own app.",
		},
		opaque: {
			badge: "badge-warning",
			help: "The page loaded, but it is not a Rune Lab app on this origin.",
		},
		unreachable: { badge: "badge-error", help: "The page did not load." },
	};
	const status = $derived(STATUS[app.status]);

	// Edited on its own; "Go" is what changes the watched page.
	let draft = $state(untrack(() => observer.targetUrl));
</script>

<div class="flex h-full w-full flex-col bg-base-100">
	<form
		class="flex shrink-0 items-center gap-2 border-b border-base-300 p-2"
		onsubmit={(event) => {
			event.preventDefault();
			observer.targetUrl = draft;
		}}
	>
		<span class={["badge badge-sm shrink-0", status.badge]} role="status">
			{app.status}
		</span>
		<input
			type="text"
			class="input input-sm flex-1 font-mono"
			aria-label="Watched page"
			bind:value={draft}
		/>
		<button type="submit" class="btn btn-primary btn-sm">Go</button>
		<button type="button" class="btn btn-sm" onclick={() => app.reload()}>
			Reload
		</button>
	</form>
	{#if status.help}
		<p class="shrink-0 px-3 py-2 text-xs opacity-70">{status.help}</p>
	{/if}
	{#key observer.targetUrl}
		<iframe
			{@attach (frame) => app.watch(frame)}
			src={observer.targetUrl}
			title="Watched app"
			class="w-full flex-1 border-0"
		></iframe>
	{/key}
</div>
