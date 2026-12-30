import type { ItemPresenter } from "rune-lab/core";
import type { Theme } from "./stores/theme.svelte.ts";

const LABEL_OVERRIDES: Record<string, string> = {
	cmyk: "CMYK",
};

export function themeLabel(name: string): string {
	if (name === "system") return "System";
	return LABEL_OVERRIDES[name] ?? name.charAt(0).toUpperCase() + name.slice(1);
}

export const themePresenter: ItemPresenter<Theme> = {
	id: (t) => t.name,
	present: (t) => ({ label: themeLabel(t.name), key: t.name }),
};
