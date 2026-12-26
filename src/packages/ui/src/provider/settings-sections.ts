import type { SettingsFieldSchema } from "rune-lab/core";
import { settingsSections } from "rune-lab/core";
import type { Component } from "svelte";
import { useCell } from "../reactivity/use-cell.svelte.ts";
import { getKernel } from "./context.ts";

export interface SettingsSection {
	id: string;
	label: string;
	icon?: string;
	fields?: SettingsFieldSchema[];
	component?: Component;
	pluginId?: string;
}

/**
 * Reads settings sections from the live contributions cell.
 * MUST be called during component initialization (it calls getContext).
 */
export function getSettingsSections(): SettingsSection[] {
	const kernel = getKernel();
	const contributions = useCell(kernel, "contributions");
	return (contributions.current.get(settingsSections) ??
		[]) as SettingsSection[];
}
