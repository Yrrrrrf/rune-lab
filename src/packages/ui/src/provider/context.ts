import type { Kernel, Translator } from "rune-lab/core";
import { getContextSymbol } from "rune-lab/core";
import { getContext } from "svelte";

export const RUNE_LAB_CONTEXT: {
	kernel: symbol;
	app: symbol;
	persistence: symbol;
} = {
	kernel: Symbol("rl:kernel"),
	app: Symbol("rl:app"),
	persistence: Symbol("rl:persistence"),
} as const;

export function getKernel<TCells = Record<string, unknown>>(): Kernel<TCells> {
	const kernel = getContext<Kernel<TCells>>(RUNE_LAB_CONTEXT.kernel);
	if (!kernel) {
		throw new Error(
			"[rune-lab] getKernel() found no Kernel. Did you wrap your application in <RuneProvider>?",
		);
	}
	return kernel;
}

/**
 * Creates the `get<Slot>Store()` function of a plugin slot. Declare it in the
 * plugin's `context.ts`, apart from `plugin.ts`: components import the accessor
 * and `plugin.ts` imports the components, so together they would form a cycle.
 */
export function createAccessor<T>(pluginId: string, slotName: string): () => T {
	const contextKey = getContextSymbol(pluginId, slotName);
	const storeName = `${slotName.charAt(0).toUpperCase()}${slotName.slice(1)}Store`;
	return () => {
		const store = getContext<T>(contextKey);
		if (!store) {
			throw new Error(
				`[rune-lab] get${storeName}() found no ${storeName}. Did you register ${pluginId} in <RuneProvider plugins={[…]}>?`,
			);
		}
		return store;
	};
}

const I18N_MESSAGES_KEY = getContextSymbol("rune-lab.i18n", "messages");

const passthroughTranslator: Translator = (_key, fallback) => fallback;

export function getT(): Translator {
	return getContext<Translator>(I18N_MESSAGES_KEY) ?? passthroughTranslator;
}
