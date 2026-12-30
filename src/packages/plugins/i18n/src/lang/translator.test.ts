import {
	createInMemoryDriver,
	createKernel,
	type Translator,
} from "rune-lab/core";
import { expect, it } from "vite-plus/test";
import { i18n } from "../plugin.ts";
import { createTranslator } from "./translator.ts";

it("translates a key with dots into the current language", () => {
	let locale = "es";
	const t = createTranslator(() => locale);
	expect(t("layout.text.show_more", "fallback")).toBe("Mostrar más");
	locale = "de";
	expect(t("layout.text.show_more", "fallback")).toBe("Mehr anzeigen");
});

it("uses the fallback for an unknown key", () => {
	expect(createTranslator(() => "es")("no.such.key", "fallback")).toBe(
		"fallback",
	);
});

it("takes an app's own translations, which win over ours", async () => {
	const messages = {
		es: { "counter.reset": "Reiniciar", "layout.text.show_more": "Ver más" },
	};
	let locale = "es";
	const kernel = createKernel([i18n], {
		persistence: createInMemoryDriver(),
		pluginConfig: { "rune-lab.i18n": { messages } },
		localeAdapter: {
			locales: ["es", "fr"],
			getLocale: () => locale,
			setLocale: (next) => void (locale = next),
			onChange: () => () => {},
		},
	});
	const t = kernel.stores.get("rl:rune-lab.i18n:messages") as Translator;
	expect(t("counter.reset", "Reset")).toBe("Reiniciar");
	expect(t("layout.text.show_more", "Show more")).toBe("Ver más");
	expect(t("layout.text.show_less", "Show less")).toBe("Mostrar menos");
	locale = "fr";
	expect(t("counter.reset", "Reset")).toBe("Reset");
	expect(t("layout.text.show_more", "Show more")).toBe("Afficher plus");
	await kernel.dispose();
});
