import type { Translator } from "rune-lab/core";
import { m } from "./messages.ts";

/** Finds a message by its key in `translations/`, such as "layout.nav.close_navigation". */
export function createTranslator(): Translator {
	return (key, fallback) => {
		const message = m[key];
		return typeof message === "function" ? message() : fallback;
	};
}
