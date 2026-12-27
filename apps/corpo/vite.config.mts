import "../../config/deno-pipes.ts"; // SvelteKit + tsrs under Deno, see the file
// vite plus

// sveltekit
import adapter from "@sveltejs/adapter-static";
import { sveltekit } from "@sveltejs/kit/vite";
// customization
import tailwindcss from "@tailwindcss/vite";
import { defineConfig, loadEnv, type PluginOption } from "vite-plus";

// Lab sets these to serve corpo next to itself, see apps/lab/watch-app.ts
const { BASE_PATH = "", OUT_DIR = "build" } = loadEnv("", ".", [
	"BASE_PATH",
	"OUT_DIR",
]);

export default defineConfig({
	plugins: [
		tailwindcss(),
		sveltekit({
			paths: { base: BASE_PATH as `/${string}` },
			compilerOptions: {
				runes: ({ filename }) =>
					filename.split(/[/\\]/).includes("node_modules") ? undefined : true,
			},
			adapter: adapter({
				pages: OUT_DIR,
				fallback: "index.html",
				strict: true,
			}),
		}),
	] as PluginOption[],
});
