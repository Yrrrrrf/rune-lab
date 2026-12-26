#!/usr/bin/env -S deno run -A
// Assemble the publishable npm layout at build/:
//
//   build/package.json  <- root deno.json (identity) + ui/plugin deno.jsons (exports, deps)
//   build/README.md     <- copied from repo root
//   build/LICENSE       <- copied from repo root
//
// Usage: deno run -A scripts/manifest.ts
//
// core + ui always ship, plus every plugin in scripts/plugins.ts. svelte-package
// packages all of src/packages, so a plugin directory missing from that registry
// would ship without an export: that is an error here.
//
// Run from the repo root, after svelte-package has filled build/dist.
// The root deno.json is the canonical source for name/version/description/
// license/repository.

// "npm:@scope/pkg@^1.2" | "npm:pkg@^1" | "npm:pkg" -> { name, range }
const parseNpmSpec = (spec: string): { name: string; range: string } => {
	const m = spec.replace(/^npm:/, "").match(/^((?:@[^/]+\/)?[^@]+)(?:@(.+))?$/);
	if (m === null) throw new Error(`unparseable npm spec: ${spec}`);
	return { name: m[1], range: m[2] ?? "*" };
};

import { PLUGIN_DEPS, PLUGINS } from "./plugins.ts";

const plugins = PLUGINS;

// 1. The registry and the plugin directories must agree
const dirs = [...Deno.readDirSync("src/packages/plugins")]
	.filter((d) => d.isDirectory)
	.map((d) => d.name);
const unregistered = dirs.filter(
	(d) => !(plugins as readonly string[]).includes(d),
);
const absent = plugins.filter((p) => !dirs.includes(p));
if (unregistered.length > 0 || absent.length > 0) {
	console.error(
		`Error: scripts/plugins.ts does not match src/packages/plugins. Unregistered: ${unregistered.join(", ") || "none"}. Missing: ${absent.join(", ") || "none"}`,
	);
	Deno.exit(1);
}

// 2. Validate dependency closure
for (const p of plugins) {
	const deps = PLUGIN_DEPS[p];
	const missing = deps.filter((d) => !plugins.includes(d));
	if (missing.length > 0) {
		console.error(
			`Error: Plugin "${p}" is missing required dependencies: ${missing.join(
				", ",
			)}`,
		);
		Deno.exit(1);
	}
}

const root = JSON.parse(await Deno.readTextFile("deno.json"));

// "git+https://github.com/user/repo.git" -> "https://github.com/user/repo"
const repoUrl = root.repository.url.replace(/^git\+/, "").replace(/\.git$/, "");

// svelte-package 4 layout: code in dist/src/<path>/src, declarations in dist/types/<path>/src
const member = (path: string, svelteEntry = true) => ({
	types: `./dist/types/${path}/src/mod.d.ts`,
	...(svelteEntry ? { svelte: `./dist/src/${path}/src/mod.js` } : {}),
	default: `./dist/src/${path}/src/mod.js`,
});

const exports = {
	".": member("ui"),
	"./ui": member("ui"),
	"./core": member("core", false), // core has no svelte components
	...Object.fromEntries(plugins.map((p) => [`./${p}`, member(`plugins/${p}`)])),
};

// Gather dependencies from every shipped member's deno.json
const packages = [
	"src/packages/ui",
	"src/packages/core",
	...plugins.map((p) => `src/packages/plugins/${p}`),
];

const DEV_DEPS = new Set([
	"svelte",
	"tailwindcss",
	"daisyui",
	"@inlang/paraglide-js",
	"@sveltejs/vite-plugin-svelte",
	"@sveltejs/adapter-static",
	"@tailwindcss/vite",
]);

const dependencies: Record<string, string> = {};

for (const pkgPath of packages) {
	const pkgDeno = JSON.parse(await Deno.readTextFile(`${pkgPath}/deno.json`));
	const imports = pkgDeno.imports || {};
	for (const [_, val] of Object.entries(imports)) {
		if (typeof val === "string" && val.startsWith("npm:")) {
			const { name, range } = parseNpmSpec(val);
			if (
				!DEV_DEPS.has(name) &&
				!(name === "rune-lab" || name.startsWith("rune-lab/"))
			) {
				dependencies[name] = range;
			}
		}
	}
}

const manifest = {
	name: "rune-lab",
	version: root.version,
	description: root.description,
	readme: root.readme,
	license: root.license,
	repository: root.repository,
	homepage: `${repoUrl}#readme`,
	bugs: `${repoUrl}/issues`,
	type: "module",
	files: ["dist"],
	svelte: exports["."].svelte,
	exports,
	peerDependencies: {
		svelte: "^5",
	},
	dependencies,
};

await Deno.mkdir("build", { recursive: true });
await Deno.writeTextFile(
	"build/package.json",
	`${JSON.stringify(manifest, null, 2)}\n`,
);
console.log(
	`  wrote    build/package.json (${manifest.name}@${manifest.version})`,
);
console.log(`  plugins  ${plugins.length > 0 ? plugins.join(", ") : "(none)"}`);

for (const file of ["README.md", "LICENSE"]) {
	await Deno.copyFile(file, `build/${file}`);
	console.log(`  copied   ${file} -> build/${file}`);
}
