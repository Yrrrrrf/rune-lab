import { afterEach, expect, it } from "vite-plus/test";
import { baseLocale, overwriteGetLocale } from "./paraglide/runtime.js";
import { createTranslator } from "./translator.ts";

afterEach(() => overwriteGetLocale(() => baseLocale));

it("translates a key with dots into the current language", () => {
	overwriteGetLocale(() => "es");
	const t = createTranslator();
	expect(t("layout.text.show_more", "fallback")).toBe("Mostrar más");
});

it("uses the fallback for an unknown key", () => {
	expect(createTranslator()("no.such.key", "fallback")).toBe("fallback");
});
