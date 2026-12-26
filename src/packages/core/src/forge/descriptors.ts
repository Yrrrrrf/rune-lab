export interface SlotDescriptor {
	slotName: string;
	contextKey: symbol;
}

export interface PersistenceHandle {
	get(key: string): string | null | Promise<string | null>;
	set(key: string, value: string): void | Promise<void>;
	remove(key: string): void | Promise<void>;
}

export function getContextSymbol(pluginId: string, slotName: string): symbol {
	return Symbol.for(`rl:${pluginId}:${slotName}`);
}
