import { expect, it } from "vite-plus/test";
import { CURRENCIES } from "./money/stores/currency.svelte.ts";
import { i18nSettings } from "./settings.ts";

const optionsOf = (id: string, store: unknown) =>
	i18nSettings.fields.find((f) => f.id === id)?.options?.(store);

it("offers the languages of the store", () => {
	const available = [{ code: "es", flag: "🇲🇽" }];
	const options = optionsOf("rune-lab.i18n.language", { available });
	expect(options?.map((o) => o.value)).toEqual(["es"]);
	expect(options?.[0].label).toBeTruthy();
});

it("offers the currencies of the store", () => {
	const options = optionsOf("rune-lab.i18n.currency", {
		available: CURRENCIES,
	});
	expect(options?.map((o) => o.value)).toEqual(CURRENCIES.map((c) => c.code));
});
