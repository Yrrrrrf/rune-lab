import type { SettingsSchema } from "rune-lab/core";
import { describe, expect, it } from "vite-plus/test";

const files = import.meta.glob<Record<string, string>>(
	"./translations/*.json",
	{ eager: true, import: "default" },
);
const { "./translations/en.json": english, ...others } = files;

// Every `t("key", "Fallback")` in the library.
const sources = import.meta.glob<string>(
	["../../../../**/src/**/*.{svelte,ts}", "!**/*.test.*", "!**/paraglide/**"],
	{ eager: true, query: "?raw", import: "default" },
);
const calls = Object.values(sources).flatMap((source) =>
	[...source.matchAll(/\bt\(\s*"([^"]+)",\s*"([^"]*)"/g)].map(
		([, key, fallback]) => [key, fallback] as const,
	),
);

// The labels that plugins declare in their settings.ts.
const settings = Object.values(
	import.meta.glob<Record<string, SettingsSchema>>(
		"../../../*/src/settings.ts",
		{ eager: true },
	),
)
	.flatMap((module) => Object.values(module))
	.flatMap(({ id, label, fields }) => [
		[id, label] as const,
		...fields.flatMap((field) => [
			[field.id, field.label] as const,
			...(field.options?.(undefined) ?? []).map(
				(option) => [`${field.id}.${option.value}`, option.label] as const,
			),
		]),
	])
	.map(([id, label]) => [`settings.${id}`, label] as const);

describe("translations", () => {
	it.each(Object.entries(others))("%s has every label", (_, labels) => {
		expect(Object.keys(labels).sort()).toEqual(Object.keys(english).sort());
		expect(Object.values(labels).every((label) => label.trim())).toBe(true);
	});

	it("finds the labels in the code", () => {
		expect(calls.length).toBeGreaterThan(50);
		expect(settings.length).toBeGreaterThan(15);
	});

	it.each([...calls, ...settings])("%s is in en.json", (key, label) => {
		expect(english[key]).toBe(label);
	});
});
