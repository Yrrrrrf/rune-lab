<script lang="ts">
	import { getT } from "rune-lab/ui";
	import { onMount } from "svelte";
	import { getRegistryStore, getShortcutStore } from "../context.ts";
	import { installSettingsRoute } from "../settings-modal/route.svelte.ts";
	import { bindShortcuts } from "./hotkeys.svelte.ts";

	const registryStore = getRegistryStore();
	const shortcutStore = getShortcutStore();
	const t = getT();

	onMount(() => {
		const unbindShortcuts = bindShortcuts(shortcutStore);
		const uninstallRoute = installSettingsRoute(registryStore);
		return () => {
			unbindShortcuts();
			uninstallRoute();
		};
	});

	let dialogEl = $state<HTMLDialogElement>();

	$effect(() => {
		if (dialogEl) {
			if (registryStore.activePaletteId) {
				dialogEl.showModal();
			} else {
				dialogEl.close();
			}
		}
	});

	$effect(() => {
		const activePalettes = registryStore.palettes;
		for (const palette of activePalettes) {
			if (palette.hotkey) {
				shortcutStore.register({
					id: `rl:palette:${palette.id}`,
					keys: palette.hotkey,
					label: t(`palettes.open.${palette.id}`, `Open ${palette.title}`),
					scope: "global",
					handler: (e) => {
						e.preventDefault();
						registryStore.open(palette.id);
					},
				});
			}
			for (const entry of palette.sectionHotkeys ?? []) {
				shortcutStore.register({
					id: `rl:palette:${palette.id}:${entry.section}`,
					keys: entry.hotkey,
					label: t(`palettes.open.${entry.section}`, `Open ${entry.title}`),
					scope: "global",
					handler: (e) => {
						e.preventDefault();
						registryStore.open(palette.id, entry.section);
					},
				});
			}
		}

		return () => {
			for (const palette of activePalettes) {
				if (palette.hotkey) {
					shortcutStore.unregister(`rl:palette:${palette.id}`);
				}
				for (const entry of palette.sectionHotkeys ?? []) {
					shortcutStore.unregister(`rl:palette:${palette.id}:${entry.section}`);
				}
			}
		};
	});

	const activePalette = $derived(
		registryStore.palettes.find((p) => p.id === registryStore.activePaletteId),
	);
</script>

<dialog
	bind:this={dialogEl}
	class="modal items-start pt-[10vh] backdrop-blur-sm"
	onclose={() => registryStore.close()}
>
	{#if activePalette}
		{const Renderer = $derived(activePalette.renderer)}
		<div
			class="modal-box p-0 overflow-hidden border border-base-300 shadow-2xl {activePalette.boxClass ??
			'max-w-2xl'} w-full flex flex-col"
		>
			{#if Renderer}
				<Renderer />
			{/if}
		</div>
		<form method="dialog" class="modal-backdrop">
			<button type="submit" onclick={() => registryStore.close()}>
				{t("ui.modal.close", "close")}
			</button>
		</form>
	{/if}
</dialog>
