import type { Translator } from "rune-lab/core";
import { m } from "./messages.ts";

/** An app's own labels, by language and key: `{ es: { "counter.reset": "Reiniciar" } }`. */
export type Translations = Readonly<
	Record<string, Readonly<Record<string, string>>>
>;

/** Looks for a key in the app's translations first, then in Rune Lab's `translations/`. */
export function createTranslator(
	getLocale: () => string,
	translations: Translations = {},
): Translator {
	return (key, fallback) => {
		const locale = getLocale();
		const own = translations[locale]?.[key];
		if (own !== undefined) return own;
		const message = m[key];
		return typeof message === "function" ? message({}, { locale }) : fallback;
	};
}
