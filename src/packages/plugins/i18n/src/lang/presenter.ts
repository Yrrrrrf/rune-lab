import type { ItemPresenter } from "rune-lab/core";
import { getLanguageName, type Language } from "./store.svelte.ts";

export const languagePresenter: ItemPresenter<Language> = {
	id: (l) => l.code,
	present: (l) => ({ label: getLanguageName(l), icon: l.flag }),
};
