#!/usr/bin/env -S deno run -A
// Writes build/package.json, and copies README and LICENSE next to it.
//
// Nothing about the package is listed here, it is all read from deno.json files:
//   root     name, version, description, license, repository, workspace, main export
//   members  exports and dependencies (their npm: imports)
//   apps     which of those are peers: the ones every app installs itself
//
// Run from the repo root, after svelte-package has filled build/dist.

type DenoJson = {
	exports: Record<string, string>;
	imports?: Record<string, string>;
};

const readJson = (path: string) => JSON.parse(Deno.readTextFileSync(path));

function* walk(dir: string): Generator<string> {
	for (const entry of Deno.readDirSync(dir)) {
		const path = `${dir}/${entry.name}`;
		if (entry.isDirectory) yield* walk(path);
		else yield path;
	}
}

const root = readJson("deno.json");
const sources = "src/packages";
const members = (root.workspace as string[]).map((dir) => {
	const path = dir.replace(/^\.\//, "").slice(sources.length + 1);
	return {
		path,
		name: path.split("/").at(-1)!,
		config: readJson(`${dir}/deno.json`) as DenoJson,
	};
});

// svelte-package ships every directory it finds, so each one has to be a member.
const known = members.map((m) => m.path);
const strays = [...walk("build/dist/src")]
	.map((f) => f.match(/^build\/dist\/src\/(.+)\/src\/mod\.js$/)?.[1])
	.filter((path) => path && !known.includes(path));
if (strays.length > 0)
	throw new Error(`Not in the deno.json workspace: ${strays.join(", ")}`);

// "./src/mod.ts" of member "plugins/api" -> its compiled code and types
const target = (path: string, source: string) => {
	const file = `${path}/${source.replace(/^\.\//, "").replace(/\.ts$/, "")}`;
	const code = `./dist/src/${file}.js`;
	const usesSvelte = [...walk(`build/dist/src/${path}`)].some((f) =>
		/\.svelte(\.js)?$/.test(f),
	);
	return {
		types: `./dist/types/${file}.d.ts`,
		...(usesSvelte ? { svelte: code } : {}),
		default: code,
	};
};

const main = members.find((m) =>
	root.exports.startsWith(`./${sources}/${m.path}/`),
);
if (!main) throw new Error(`"exports" in deno.json is not in a member.`);
const exports = Object.fromEntries([
	[".", target(main.path, main.config.exports["."])],
	...members.map((m) => [`./${m.name}`, target(m.path, m.config.exports["."])]),
]);

const npmImports = (config: DenoJson) =>
	Object.values(config.imports ?? {}).flatMap((spec) => {
		const npm = spec.match(/^npm:((?:@[^/]+\/)?[^@/]+)(?:@([^/]+))?/);
		return npm ? [{ name: npm[1], range: npm[2] ?? "*" }] : [];
	});

const apps = [...Deno.readDirSync("apps")]
	.filter((entry) => entry.isDirectory)
	.map((entry) => npmImports(readJson(`apps/${entry.name}/deno.json`)));
const isPeer = (name: string) =>
	apps.length > 0 && apps.every((app) => app.some((dep) => dep.name === name));

const peerDependencies: Record<string, string> = {};
const dependencies: Record<string, string> = {};
for (const { config } of members)
	for (const { name, range } of npmImports(config))
		(isPeer(name) ? peerDependencies : dependencies)[name] = range;

// Whatever the compiled code imports has to be installed with the package.
const declared = { [root.name]: "", ...dependencies, ...peerDependencies };
for (const file of walk("build/dist")) {
	if (!/\.(js|ts|svelte)$/.test(file) || /\.test\./.test(file)) continue;
	const code = Deno.readTextFileSync(file).replace(/\/\*[\s\S]*?\*\//g, "");
	for (const [, name] of code.matchAll(
		/(?:\bfrom|\bimport)\s*["']((?:@[\w.-]+\/)?[\w-][\w.-]*)(?:\/[^"']*)?["']/g,
	))
		if (!(name in declared))
			throw new Error(`${file} imports "${name}": add it to its deno.json`);
}

const repository = root.repository.url.replace(/^git\+|\.git$/g, "");
const manifest = {
	name: root.name,
	version: root.version,
	description: root.description,
	readme: root.readme,
	license: root.license,
	repository: root.repository,
	homepage: `${repository}#readme`,
	bugs: `${repository}/issues`,
	type: "module",
	files: ["dist"],
	svelte: exports["."].svelte,
	exports,
	peerDependencies,
	dependencies,
};

Deno.writeTextFileSync(
	"build/package.json",
	`${JSON.stringify(manifest, null, 2)}\n`,
);
for (const file of [root.readme, "LICENSE"])
	Deno.copyFileSync(file, `build/${file}`);
console.log(`✓ ${manifest.name}@${manifest.version}: ${known.join(", ")}`);
