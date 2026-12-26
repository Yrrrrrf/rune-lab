import type { ConfigStore } from "rune-lab/core";
import { createAccessor } from "rune-lab/ui";
import type { Language } from "./lang/store.svelte.ts";
import type { CurrencyStore } from "./money/stores/currency.svelte.ts";
import type { ExchangeRateStore } from "./money/stores/exchange-rate.svelte.ts";

export const I18N_PLUGIN_ID = "rune-lab.i18n";

export const getLanguageStore = createAccessor<ConfigStore<Language, "code">>(
	I18N_PLUGIN_ID,
	"language",
);
export const getCurrencyStore = createAccessor<CurrencyStore>(
	I18N_PLUGIN_ID,
	"currency",
);
export const getExchangeRateStore = createAccessor<ExchangeRateStore>(
	I18N_PLUGIN_ID,
	"exchangeRate",
);
