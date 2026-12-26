import type { ForgedPlugin, SlotSpec } from "rune-lab/core";
import {
	contribute,
	definePlugin,
	defineSlot,
	settingsSections,
} from "rune-lab/core";
import type { CommandStore } from "./commands/store.svelte.ts";
import { createCommandStore } from "./commands/store.svelte.ts";
import { PALETTES_PLUGIN_ID } from "./context.ts";
import PaletteHost from "./host/PaletteHost.svelte";
import type { ToastStore } from "./notifications/store.svelte.ts";
import { createToastStore } from "./notifications/store.svelte.ts";
import Toaster from "./notifications/Toaster.svelte";
import CommandPalette from "./palettes/commands/CommandPalette.svelte";
import type {
	PaletteRegistryStore,
	RouterAdapter,
} from "./registry/registry.svelte.ts";
import { createPaletteRegistryStore } from "./registry/registry.svelte.ts";
import SettingsModal from "./SettingsModal.svelte";
import ShortcutSettings from "./shortcuts/ShortcutSettings.svelte";
import type { ShortcutStore } from "./shortcuts/store.svelte.ts";
import { createShortcutStore } from "./shortcuts/store.svelte.ts";

interface RegistrySlotConfig {
	router?: RouterAdapter;
}

type PalettesSlots = {
	command: SlotSpec<unknown, CommandStore>;
	shortcut: SlotSpec<unknown, ShortcutStore>;
	toast: SlotSpec<unknown, ToastStore>;
	registry: SlotSpec<RegistrySlotConfig, PaletteRegistryStore>;
};

export const palettes: ForgedPlugin<typeof PALETTES_PLUGIN_ID, PalettesSlots> =
	definePlugin({
		id: PALETTES_PLUGIN_ID,
		requires: ["rune-lab.layout"],
		slots: {
			command: defineSlot({
				create: () => createCommandStore(),
			}),
			shortcut: defineSlot({
				create: () => createShortcutStore(),
			}),
			toast: defineSlot({
				create: () => createToastStore(),
			}),
			registry: defineSlot({
				create: (ctx) => {
					const store = createPaletteRegistryStore(
						ctx.config as RegistrySlotConfig,
					);
					store.register({
						id: "commands",
						title: "Commands",
						hotkey: "cmd+shift+k,ctrl+shift+k",
						renderer: CommandPalette,
					});
					store.register({
						id: "settings",
						title: "Settings",
						hotkey: "cmd+,,ctrl+,",
						renderer: SettingsModal,
						boxClass: "max-w-4xl",
						sectionHotkeys: [
							{
								hotkey: "cmd+/,ctrl+/",
								section: "shortcuts",
								title: "Shortcuts",
							},
						],
					});
					return store;
				},
			}),
		},
		contributions: [
			contribute(settingsSections, {
				id: "shortcuts",
				label: "Shortcuts",
				icon: "⌨️",
				component: ShortcutSettings,
			}),
		],
		overlays: [PaletteHost, Toaster],
	});
