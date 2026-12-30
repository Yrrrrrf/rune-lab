// @vitest-environment jsdom
import {
	createInMemoryDriver,
	createKernel,
	type LocaleAdapter,
} from "rune-lab/core";
import { afterEach, expect, it, vi } from "vite-plus/test";
import { i18n } from "../plugin.ts";
import type { Language } from "./store.svelte.ts";

afterEach(() => vi.restoreAllMocks());

const languageOf = (kernel: { stores: ReadonlyMap<string, unknown> }) =>
	(
		kernel.stores.get("rl:rune-lab.i18n:language") as {
			current: Language["code"];
		}
	).current;

it.each([
	["the browser's language", ["fr-CA", "en"], null, "fr"],
	["the next one if the first has no translation", ["sv", "ja"], null, "ja"],
	["English if none has a translation", ["sv"], null, "en"],
	["the saved language before the browser's", ["fr"], "ko", "ko"],
])("starts in %s", async (_, languages, saved, expected) => {
	vi.spyOn(navigator, "languages", "get").mockReturnValue(languages);
	// Paraglide reloads the page when the language changes, which jsdom can't do.
	vi.spyOn(console, "error").mockImplementation(() => {});
	const kernel = createKernel([i18n], {
		persistence: {
			get: (key) => (key.endsWith("language") ? saved : null),
			set() {},
			remove() {},
		},
	});
	expect(languageOf(kernel)).toBe(expected);
	await kernel.dispose();
});

it("starts in the language of the app's adapter", async () => {
	const kernel = createKernel([i18n], {
		persistence: createInMemoryDriver(),
		localeAdapter: {
			locales: ["ar", "es"],
			getLocale: () => "es",
			setLocale() {},
			onChange: () => () => {},
		},
	});
	expect(languageOf(kernel)).toBe("es");
	await kernel.dispose();
});

it("gives the page the language and its direction", async () => {
	let locale = "ar";
	const localeAdapter: LocaleAdapter = {
		locales: ["ar", "es"],
		getLocale: () => locale,
		setLocale: (next) => void (locale = next),
		onChange: () => () => {},
	};
	const kernel = createKernel([i18n], {
		persistence: createInMemoryDriver(),
		localeAdapter,
	});
	const page = document.documentElement;
	expect([page.lang, page.dir]).toEqual(["ar", "rtl"]);
	const language = kernel.stores.get("rl:rune-lab.i18n:language") as {
		set(code: Language["code"]): void;
	};
	language.set("es");
	expect([page.lang, page.dir]).toEqual(["es", "ltr"]);
	await kernel.dispose();
});
