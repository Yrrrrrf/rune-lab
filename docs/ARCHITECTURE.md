# Architecture

Rune Lab is a small kernel plus plugins. `RuneProvider` hands your plugins to the
kernel, the kernel builds their stores, and components read those stores from
Svelte context.

```
your app
  └─ RuneProvider            plugins + config
       └─ kernel             resolves plugins, creates stores, collects UI
            ├─ stores        one per plugin slot, provided as Svelte context
            ├─ overlays      components always mounted (palettes, toasts)
            └─ contributions items plugins add to shared lists (settings, status bar)
```

## Packages

| Path                     | Import              | Role                                                |
| ------------------------ | ------------------- | --------------------------------------------------- |
| `src/packages/core`      | `rune-lab/core`     | Kernel, plugin definitions, persistence. No Svelte. |
| `src/packages/ui`        | `rune-lab`          | `RuneProvider`, context helpers, shared components  |
| `src/packages/plugins/*` | `rune-lab/<plugin>` | The bundled plugins, see [plugins.md](./plugins.md) |
| `apps/lab`               | –                   | Test bench for the published package                |
| `apps/corpo`             | –                   | Example site built with `rune-lab/corpo`            |

Imports only go one way: `core` ← `ui` ← plugins. A plugin may import another one
only if it lists it in `requires`.

## Startup

`createKernel` does this once, when `RuneProvider` is created:

1. Flatten the plugin list. If an id is repeated, the first one wins.
2. Check `requires` and sort the plugins. A missing or circular requirement throws
   an error that names the plugins.
3. Sort the slots by `dependsOn` and create each store with its config, its
   persistence and the stores it depends on.
4. Collect overlays and contributions.

Config and plugins are read once. To replace them, remount the provider. When it
unmounts, the kernel calls `dispose()` on every store that has one.

## Persistence

A slot with `persist` gets a handle to the app's storage, with keys prefixed as
`<plugin id>:<slot>:<key>`, for example `rune-lab.layout:theme:theme`. Without it,
the same handle only writes to memory. `localStorage` is the default; pass
`config.persistence` to use another driver.

## Avoiding import cycles

A plugin's components need its stores, and `plugin.ts` needs its components. So the
store accessors live in their own file:

```
plugin.ts ──→ components ──→ context.ts
    └──────────────────────────↑
```

`context.ts` never imports `plugin.ts` or a component. `just check` fails if a
cycle appears.

## Icons

`Icon` draws the icons Rune Lab uses from inlined SVG
(`src/packages/ui/src/selectors/icons.ts`). Any other `set:name` is rendered with
`<iconify-icon>`, which the app has to import. Names without a `:` are shown as
text, so emoji work.

## Build

`just build` writes the npm package to `build/`:

1. Compile the translations with Paraglide.
2. Package all of `src/packages` with `@sveltejs/package`: code in `dist/src`,
   types in `dist/types`.
3. `scripts/manifest.ts` writes `package.json` from the root `deno.json` and the
   registry in `scripts/plugins.ts`.
4. `scripts/build.nu` removes development files, sets the version and checks that
   every export exists.

The root `deno.json` is the only place the version is set.

## Commands

| Command        | What it does                                                        |
| -------------- | ------------------------------------------------------------------- |
| `just prepare` | Clean install of the workspace and the apps                         |
| `just run lab` | Build, inject into the apps, start one of them                      |
| `just test`    | Tests for every package (`-p` runs them in parallel)                |
| `just check`   | Formatting, lint, audit (cycles, dead code, dependencies) and types |
| `just ci`      | `test` and `check`                                                  |
| `just publish` | Build and publish to npm                                            |

fallow, the audit tool, only reads `package.json`, and this repo declares its
dependencies in `deno.json`. When you add one, also add it to `ignoreDependencies`
in `config/fallowrc.json`.
