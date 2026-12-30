import { expect, it } from "vite-plus/test";
import { layoutSettings } from "./settings.ts";

it("offers the themes of the store", () => {
	const field = layoutSettings.fields.find(
		(f) => f.id === "rune-lab.layout.theme",
	);
	const available = [{ name: "system" }, { name: "cmyk" }];
	expect(field?.options?.({ available })).toEqual([
		{ value: "system", label: "System", key: "system" },
		{ value: "cmyk", label: "CMYK", key: "cmyk" },
	]);
	expect(field?.options?.(undefined)).toEqual([]);
});
