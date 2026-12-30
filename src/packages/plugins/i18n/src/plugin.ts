import { Schema } from "effect";
import type {
	ConfigStore,
	ForgedPlugin,
	SlotSpec,
	Translator,
} from "rune-lab/core";
import { definePlugin, defineSlot } from "rune-lab/core";
import { I18N_PLUGIN_ID } from "./context.ts";
import { createLanguageStore, type Language } from "./lang/store.svelte.ts";
import { getLocale } from "./lang/paraglide/runtime.js";
import { createTranslator, type Translations } from "./lang/translator.ts";
import {
	type CurrencyConfig,
	type CurrencyStore,
	createCurrencyStore,
} from "./money/stores/currency.svelte.ts";
import {
	createExchangeRateStore,
	type ExchangeRateStore,
} from "./money/stores/exchange-rate.svelte.ts";
import { i18nSettings } from "./settings.ts";

type I18nSlots = {
	language: SlotSpec<unknown, ConfigStore<Language, "code">>;
	messages: SlotSpec<Translations, Translator, Translations>;
	currency: SlotSpec<CurrencyConfig, CurrencyStore, CurrencyConfig>;
	exchangeRate: SlotSpec<
		{
			readonly exchangeRates?: {
				readonly base: string;
				readonly rates: Record<string, number>;
			};
		},
		ExchangeRateStore,
		{
			readonly exchangeRates?: {
				readonly base: string;
				readonly rates: Record<string, number>;
			};
		}
	>;
};

export const i18n: ForgedPlugin<typeof I18N_PLUGIN_ID, I18nSlots> =
	definePlugin({
		id: I18N_PLUGIN_ID,
		requires: [],
		slots: {
			language: defineSlot({
				create: (ctx) => createLanguageStore(ctx),
				persist: true,
			}),
			messages: defineSlot({
				create: (ctx) =>
					createTranslator(
						() => (ctx.locale ? ctx.locale.getLocale() : getLocale()),
						ctx.config,
					),
				config: Schema.Record({
					key: Schema.String,
					value: Schema.Record({ key: Schema.String, value: Schema.String }),
				}),
			}),
			currency: defineSlot({
				create: (ctx) => {
					const exchangeRate = ctx.stores.get(
						"exchangeRate",
					) as ExchangeRateStore;
					return createCurrencyStore(ctx, exchangeRate);
				},
				config: Schema.Struct({
					defaultCurrency: Schema.optional(Schema.String),
					currencies: Schema.optional(
						Schema.Array(
							Schema.Struct({
								code: Schema.String,
								symbol: Schema.String,
								decimals: Schema.Number,
							}),
						),
					),
				}),
				dependsOn: ["exchangeRate"],
				persist: true,
			}),
			exchangeRate: defineSlot({
				create: (ctx) => {
					const store = createExchangeRateStore();
					const config = ctx.config;
					if (config?.exchangeRates) {
						store.setRates(
							config.exchangeRates.base,
							config.exchangeRates.rates,
						);
					}
					return store;
				},
				config: Schema.Struct({
					exchangeRates: Schema.optional(
						Schema.Struct({
							base: Schema.String,
							rates: Schema.Record({
								key: Schema.String,
								value: Schema.Number,
							}),
						}),
					),
				}),
			}),
		},
		settings: i18nSettings,
	});
