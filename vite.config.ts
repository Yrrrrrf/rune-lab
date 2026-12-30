import { svelte } from "@sveltejs/vite-plugin-svelte";
import { defineConfig, type PluginOption } from "vite-plus";

const resolve = (p: string) => new URL(p, import.meta.url).pathname;
const PKGS = `./src/packages`;
const PLUGINS = `${PKGS}/plugins`;

const svelteProject = (name: string, root: string) => ({
	root: `${root}/${name}`,
	// Out of src/packages: svelte-package would package a cache written there.
	cacheDir: resolve(`./node_modules/.vite/${name}`),
	plugins: [
		svelte({
			configFile: false, // tells the compiler to skip loading tsconfig.json
			compilerOptions: {},
		}) as PluginOption,
	],
	resolve: {
		// Components mount in jsdom, so resolve Svelte's client build.
		conditions: ["browser"],
		alias: {
			"rune-lab/api": resolve("./src/packages/plugins/api/src/mod.ts"),
			"rune-lab/corpo": resolve("./src/packages/plugins/corpo/src/mod.ts"),
			"rune-lab/core": resolve("./src/packages/core/src/mod.ts"),
			"rune-lab/ui": resolve("./src/packages/ui/src/mod.ts"),
			"rune-lab/i18n": resolve("./src/packages/plugins/i18n/src/mod.ts"),
			"rune-lab/layout": resolve("./src/packages/plugins/layout/src/mod.ts"),
			"rune-lab/observer": resolve(
				"./src/packages/plugins/observer/src/mod.ts",
			),
			"rune-lab/paint": resolve("./src/packages/plugins/paint/src/mod.ts"),
			"rune-lab/palettes": resolve(
				"./src/packages/plugins/palettes/src/mod.ts",
			),
			// Last: a string alias also matches "rune-lab/...".
			"rune-lab": resolve("./src/packages/ui/src/mod.ts"),
		},
	},
	test: {
		name,
		environment: "jsdom",
		setupFiles: ["@testing-library/jest-dom/vitest"],
		globals: true,
		// Load vite-plus/test through the runner, or it can bring a second runner copy.
		server: { deps: { inline: [/vite-plus/] } },
		exclude: [
			"**/node_modules/**",
			"**/.git/**",
			"**/.svelte-kit/**",
			"**/dist/**",
			"**/build/**",
		],
	},
});

export default defineConfig({
	test: {
		projects: [
			svelteProject("ui", `${PKGS}`),
			svelteProject("api", `${PLUGINS}`),
			svelteProject("corpo", `${PLUGINS}`),
			svelteProject("paint", `${PLUGINS}`),
			svelteProject("palettes", `${PLUGINS}`),
			svelteProject("observer", `${PLUGINS}`),
			svelteProject("layout", `${PLUGINS}`),
			svelteProject("i18n", `${PLUGINS}`),
		],
	},
});
