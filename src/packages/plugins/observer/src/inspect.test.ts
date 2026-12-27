import { expect, it } from "vite-plus/test";
import { inspect } from "./inspect.ts";

it("reads fields and getters, not methods", () => {
	class Store {
		#count = 2;
		name = "lab";
		get count() {
			return this.#count;
		}
		add() {}
	}
	expect(inspect(new Store())).toEqual([
		{ name: "name", summary: '"lab"' },
		{ name: "count", summary: "2" },
	]);
});

it("survives circular values and getters that throw", () => {
	const loop: Record<string, unknown> = { id: 1 };
	loop.self = loop;
	const entries = inspect({
		loop,
		get broken() {
			throw new Error("no");
		},
	});
	expect(entries[0].summary).toBe("2 fields");
	expect(entries[0].json).toContain("[circular]");
	expect(entries[1].summary).toBe("Error: no");
});

it("hides secrets, also inside lists", () => {
	const [environments, token, empty] = inspect({
		environments: [{ id: "dev", headers: { Authorization: "Bearer abc" } }],
		accessToken: "abc",
		apiKey: null,
	});
	expect(environments.json).toContain('"dev"');
	expect(environments.json).not.toContain("abc");
	expect(token.summary).toBe("[hidden]");
	expect(empty.summary).toBe("null");
});
