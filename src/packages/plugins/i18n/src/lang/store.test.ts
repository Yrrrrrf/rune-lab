// @vitest-environment jsdom
import {
	createInMemoryDriver,
	createKernel,
	type LocaleAdapter,
} from "rune-lab/core";
import { expect, it } from "vite-plus/test";
import { i18n } from "../plugin.ts";
import type { Language } from "./store.svelte.ts";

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
