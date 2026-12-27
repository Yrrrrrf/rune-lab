const MAX_DEPTH = 5;

export const HIDDEN = "[hidden]";

/** Values that must not end up on a shared screen: tokens, passwords, request headers. */
export const isSecret = (name: string): boolean =>
	/token|secret|passw|authorization|cookie|(api|private|access).?key|^headers$/i.test(
		name,
	);

interface Entry {
	name: string;
	/** One line: the value itself, or the size of a list or object. */
	summary: string;
	/** The whole value as JSON, for lists and objects. */
	json?: string;
}

// The value comes from another window, so `instanceof` does not work on it.
const tagOf = (value: object) =>
	Object.prototype.toString.call(value).slice(8, -1);

function toPlain(value: unknown, path: object[] = []): unknown {
	if (typeof value === "bigint" || typeof value === "symbol")
		return String(value);
	if (typeof value !== "object" || value === null) return value;
	if (path.includes(value)) return "[circular]";
	if (path.length >= MAX_DEPTH) return "…";
	const inside = [...path, value];
	const tag = tagOf(value);
	if (tag === "Error" || tag === "DOMException") return String(value);
	if (tag === "Date") return String(value);
	if (tag === "Map" || tag === "Set" || Array.isArray(value))
		return Array.from(value as Iterable<unknown>, (v) => toPlain(v, inside));
	if (tag !== "Object") return `[${tag}]`;
	return Object.fromEntries(
		Object.entries(value).map(([key, v]) => [
			key,
			v != null && isSecret(key) ? HIDDEN : toPlain(v, inside),
		]),
	);
}

function describe(name: string, value: unknown): Entry {
	if (value != null && isSecret(name)) return { name, summary: HIDDEN };
	const plain = toPlain(value);
	if (typeof plain === "string")
		return { name, summary: JSON.stringify(plain) };
	if (typeof plain !== "object" || plain === null)
		return { name, summary: String(plain) };
	const size = Object.keys(plain).length;
	const unit = Array.isArray(plain) ? "item" : "field";
	return {
		name,
		summary: `${size} ${unit}${size === 1 ? "" : "s"}`,
		json: JSON.stringify(plain, null, 2),
	};
}

/** The readable state of a store: its fields and getters, without its methods. */
export function inspect(store: unknown): Entry[] {
	if (typeof store !== "object" || store === null) return [];
	const entries = new Map<string, Entry>();
	for (
		let source: object | null = store;
		source && Object.getPrototypeOf(source);
		source = Object.getPrototypeOf(source)
	) {
		for (const name of Object.getOwnPropertyNames(source)) {
			if (name === "constructor" || entries.has(name)) continue;
			try {
				const value = (store as Record<string, unknown>)[name];
				if (typeof value !== "function")
					entries.set(name, describe(name, value));
			} catch (error) {
				entries.set(name, { name, summary: String(error) });
			}
		}
	}
	return [...entries.values()];
}
