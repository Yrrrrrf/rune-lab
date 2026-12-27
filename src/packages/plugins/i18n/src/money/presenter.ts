import type { ItemPresenter } from "rune-lab/core";
import { getCurrencyName } from "./stores/currency.svelte.ts";
import type { Currency } from "./types.ts";

export const currencyPresenter: ItemPresenter<Currency> = {
	id: (c) => c.code,
	present: (c) => ({ label: getCurrencyName(c), icon: c.symbol }),
};
