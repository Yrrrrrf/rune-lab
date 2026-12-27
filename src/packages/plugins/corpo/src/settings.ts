import { defineSettings } from "rune-lab/core";

const toggle = (property: string, label: string) => ({
	id: `corpo.${property}`,
	label,
	type: "toggle" as const,
	target: { type: "store" as const, storeId: "corpo", property },
});

/** A corpo app has no settings window. The observer uses these to control the app. */
export const corpoSettings = defineSettings({
	id: "corpo",
	label: "Company shell",
	icon: "lucide:building-complex",
	fields: [
		{
			id: "corpo.variant",
			label: "Variant",
			type: "select",
			target: { type: "store", storeId: "corpo", property: "variant" },
			options: () => [
				{ value: "consumer", label: "Consumer" },
				{ value: "internal", label: "Internal" },
				{ value: "docs", label: "Docs" },
			],
		},
		toggle("regions.header", "Header"),
		toggle("regions.navigation", "Navigation"),
		toggle("regions.statusbar", "Status bar"),
		toggle("regions.footer", "Footer"),
		toggle("showVersion", "App version"),
		toggle("showApiDetails", "API details"),
	],
});
