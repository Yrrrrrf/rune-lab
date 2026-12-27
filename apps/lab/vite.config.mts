import "../../config/deno-pipes.ts"; // SvelteKit + tsrs under Deno, see the file
// vite plus

// sveltekit
import adapter from "@sveltejs/adapter-static";
import { sveltekit } from "@sveltejs/kit/vite";
// customization
import tailwindcss from "@tailwindcss/vite";
import { defineConfig, type PluginOption } from "vite-plus";
import { watchApp, withApp } from "./watch-app.ts";

export default defineConfig({
	plugins: [
		tailwindcss(),
		watchApp("corpo"),
		sveltekit({
			compilerOptions: {
				runes: ({ filename }) =>
					filename.split(/[/\\]/).includes("node_modules") ? undefined : true,
			},
			adapter: withApp(
				"corpo",
				adapter({ fallback: "index.html", strict: true }),
			),
		}),
	] as PluginOption[],
});
