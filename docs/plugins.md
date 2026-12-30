# Plugins

`RuneProvider` loads only the plugins you pass it. Settings for a plugin go in
`config.pluginConfig`, by plugin id and then slot name.

| Import              | Requires                               | Gives you                                           |
| ------------------- | -------------------------------------- | --------------------------------------------------- |
| `rune-lab/layout`   | –                                      | Workspace layout, themes, status bar, text engine   |
| `rune-lab/palettes` | `layout`                               | Command palette, shortcuts, toasts, settings window |
| `rune-lab/i18n`     | –                                      | Languages, currencies, money components             |
| `rune-lab/api`      | –                                      | HTTP client with environments and health checks     |
| `rune-lab/observer` | `layout`                               | Watch and control another Rune Lab app              |
| `rune-lab/paint`    | –                                      | Draw marks on images                                |
| `rune-lab/corpo`    | `layout`, `palettes`, `i18n` and `api` | Company branding and a ready-made app shell         |

Every store has an accessor, such as `getThemeStore()` or `getToastStore()`. Call
it while a component initializes, not inside an event handler.

## Create a plugin

A plugin is four small files. This one adds a counter, saves it, and puts a toggle
in the settings window.

```ts
// counter/store.svelte.ts
import type { SlotContext } from "rune-lab/core";

export function createCounterStore({ persistence }: SlotContext<unknown>) {
	let count = $state(Number(persistence.get("count") ?? 0));
	let visible = $state(true);
	return {
		get count() {
			return count;
		},
		get visible() {
			return visible;
		},
		set visible(value: boolean) {
			visible = value;
		},
		increment() {
			count += 1;
			persistence.set("count", String(count));
		},
	};
}

export type CounterStore = ReturnType<typeof createCounterStore>;
```

```ts
// counter/context.ts
import { createAccessor } from "rune-lab";
import type { CounterStore } from "./store.svelte.ts";

export const COUNTER_ID = "my-app.counter";
export const getCounterStore = createAccessor<CounterStore>(
	COUNTER_ID,
	"counter",
);
```

```svelte
<!-- counter/Counter.svelte -->
<script lang="ts">
	import { getCounterStore } from "./context.ts";

	const counter = getCounterStore();
</script>

{#if counter.visible}
	<button type="button" class="btn" onclick={counter.increment}>
		{counter.count}
	</button>
{/if}
```

```ts
// counter/plugin.ts
import { definePlugin, defineSettings, defineSlot } from "rune-lab/core";
import { COUNTER_ID } from "./context.ts";
import Counter from "./Counter.svelte";
import { createCounterStore } from "./store.svelte.ts";

export const counter = definePlugin({
	id: COUNTER_ID,
	slots: {
		counter: defineSlot({ create: createCounterStore, persist: true }),
	},
	overlays: [Counter],
	settings: defineSettings({
		id: "counter",
		label: "Counter",
		fields: [
			{
				id: "counter.visible",
				label: "Show the counter",
				type: "toggle",
				target: { type: "store", storeId: "counter", property: "visible" },
			},
		],
	}),
});
```

Then pass it along: `<RuneProvider plugins={[layout, palettes, counter]}>`.

Keep the accessor in `context.ts`. If it lived in `plugin.ts`, the component and the
plugin would import each other.

| Option          | Use it to                                                                                |
| --------------- | ---------------------------------------------------------------------------------------- |
| `requires`      | List the plugins that must be loaded too                                                 |
| `slots`         | Create stores. `dependsOn` gives one store access to another, `config` validates options |
| `overlays`      | Mount components for the whole app                                                       |
| `settings`      | Add fields to the settings window                                                        |
| `contributions` | Add items to a shared list: `settingsSections`, `statusbar` or `rootTakeover`            |

### Add one to this repo

1. Create `src/packages/plugins/<name>/` with a `deno.json` and `src/mod.ts`.
2. Add it to `workspace` in the root `deno.json`, to
   `paths` in `src/tsconfig.json`, and to the aliases and projects in
   `vite.config.ts`.
3. Add its labels to every file in `src/packages/plugins/i18n/src/lang/translations`, or
   `just test` fails. A component uses `getT()`: `t("counter.reset", "Reset")`.
4. Run `just ci` and `just build`.

## layout

`Text` measures its lines before painting them, so it knows how many there are:

```svelte
<Text
	content={story}
	font="16px Inter"
	lineHeight={24}
	clamping={3}
	expandable
/>
```

`clamping` is the most lines to show, and a longer text ends in "…". `expandable` adds a
"Show more" button. Without `font` it uses the theme's. Set the font here and not with a
class, because the text is measured with it.

`RichText` does the same for `items` with different fonts, without `expandable`. An item with `break: "never"` is
painted as a badge.

For a URL or an id, `MiddleCut` from `rune-lab/ui` keeps both ends of the text and cuts the
middle.

## i18n

`getT()` from `rune-lab/ui` translates a label: `t("counter.reset", "Reset")`. Give it your
own labels by language and key. They win over Rune Lab's:

```svelte
<RuneProvider
	plugins={[layout, palettes, i18n, counter]}
	config={{
		pluginConfig: {
			"rune-lab.i18n": {
				messages: {
					es: {
						"counter.reset": "Reiniciar",
						"settings.counter.enabled": "Activar contador",
					},
				},
			},
		},
	}}
>
```

The labels in a plugin's `settings.ts` are found by id: `settings.<field id>`, and
`settings.<field id>.<value>` for an option.

A first visit starts in the browser's language, or in English if there is no translation
for it. An app with its own `localeAdapter` starts in that adapter's language. The language
picked in the settings is saved and wins over both.

The plugin sets `lang` and `dir` on `<html>`, so Arabic reads from right to left. In your
own components, use `ms-2`, `text-start` or `border-e` instead of `ml-2`, `text-left` or
`border-r`, and the layout follows.

## api

```svelte
<script lang="ts">
	import { RuneProvider } from "rune-lab";
	import { api, type ApiConfig } from "rune-lab/api";

	const apiConfig: ApiConfig = {
		environments: [
			{ id: "dev", label: "Development", baseUrl: "http://localhost:8000/" },
			{
				id: "prod",
				label: "Production",
				baseUrl: "https://api.example.com/",
				getToken: () => session.accessToken,
			},
		],
		initialEnvironment: "dev",
		health: { path: "health" },
	};
</script>

<RuneProvider
	plugins={[api]}
	config={{ pluginConfig: { "rune-lab.api": { api: apiConfig } } }}
>
	{@render children()}
</RuneProvider>
```

In a component:

```ts
const api = getApiStore();
const order = await api.post("/orders", { quantity: 2 });
const customer = await api.get("/customers/42", { schema: CustomerSchema });
```

- **Requests:** `get`, `post`, `put`, `patch`, `delete` and `request`. Paths are
  relative to the environment's `baseUrl`. With a `schema` the response is validated
  and typed; without one it is `unknown`.
- **Errors:** failures reject with the original error. Use `isResponseError` to read
  the status, or `describeApiError` for a message.
- **Limits:** 10 seconds per request and no automatic retries, unless you change them.
- **Environments:** `setEnvironment(id)` cancels pending requests. Use
  `onEnvironmentChange` to clear your own caches. Tokens are never saved.
- **Health:** one check at startup if `health` is set. `monitoring: true` repeats it
  every 30 seconds while the page is visible.
- **UI:** `<APIMonitor showEnvironmentSelector showDetails />`, or `floating`.
- **Without Svelte:** `createApiClient(config)` is the same client. On a server,
  create one per request; never share one that carries a user's token.
- **SurrealDB:** `surrealApiBaseUrl(server, namespace, database)` returns the base
  URL for `DEFINE API` routes.
- **Raw queries:** `execRaw` needs an endpoint in your backend, set with
  `execRaw: { path }`. The server must decide who may run what.

## paint

Draws marks on an image: pen, highlighter, line, arrow, rectangle, ellipse, text, numbers
and a solid cover.

```svelte
<script lang="ts">
	import { type Mark, Paint } from "rune-lab/paint";

	let marks = $state.raw<Mark[]>([]);
	let picture: Paint;
</script>

<!-- inside <RuneProvider plugins={[paint]}> -->
<Paint src="/photo.jpg" alt="Our new office" bind:marks bind:this={picture} />
```

- **Saving the marks:** `marks` is plain data in the image's own pixels. Save it as JSON
  and give it back later; it fits the image at any size. `readonly` shows them without
  the tools.
- **Saving the image:** the save button downloads a PNG in full size, and
  `picture.toBlob()` gives it to your code. An image from another site needs
  `crossorigin="anonymous"` and that site's permission (CORS).
- **Covering something private:** `marks` leaves the original image as it is. Share the PNG,
  not the image with its marks.
- **Keys:** Ctrl+Z and Ctrl+Shift+Z undo and redo. With a mark selected, the arrow keys move
  it and Delete removes it.

## corpo

`CorpoShell` replaces `RuneProvider`: it registers `layout`, `palettes`, `i18n`,
`api` and `corpo`, then draws the branded shell.

```svelte
<script lang="ts">
	import { CorpoShell } from "rune-lab/corpo";
	import { company } from "@acme/sdk";
</script>

<CorpoShell
	corpo={{ company, variant: "internal" }}
	api={apiConfig}
	config={{ app: { name: "Acme CRM", version: "1.0.0" } }}
>
	{@render children()}
</CorpoShell>
```

Keep `company` in one shared place and reuse it in every app:

```ts
import type { CompanyBrand } from "rune-lab/corpo";

export const company = {
	name: "Acme",
	tagline: "Tools for your team.",
	homeHref: "/",
	logo: { src: "/brand/logo.svg" }, // or { icon: "lucide:building-complex" }
	links: [{ id: "privacy", label: "Privacy", href: "/privacy" }],
} satisfies CompanyBrand;
```

| Variant    | Layout          | Footer | Status bar | Command button |
| ---------- | --------------- | ------ | ---------- | -------------- |
| `consumer` | Normal page     | On     | Off        | Off            |
| `internal` | Workspace       | Off    | On         | On             |
| `docs`     | Workspace, docs | Off    | Off        | Off            |

- **Settings:** a corpo app has no settings window. The header has the theme and
  language controls.
- **Regions:** turn any of them on or off with `regions: { footer: true }`. Replace
  their content with the snippets `header`, `navigation`, `workspaceStrip`,
  `detail`, `statusbar` and `footer`. The snippet `actions` adds buttons.
- **Navigation:** pass links in `corpo.navigation`, and the current URL in
  `activeHref`.
- **Changes at runtime:** `getCorpoStore().configure(next)` or
  `.setRegion("footer", false)`.
- **With your own `RuneProvider`:** pass it `{...createCorpoIntegration({ corpo })}`
  and put `CorpoLayout` inside. `CorpoShell` can't be nested in a provider.

## observer

Watches the Rune Lab app inside its frame. Add it to an app and point it at a page of
the same origin; without `target` it watches the current page.

```svelte
<RuneProvider
	plugins={[layout, observer]}
	config={{
		pluginConfig: { "rune-lab.observer": { state: { target: "/corpo/" } } },
	}}
>
```

| Section  | What it shows                                                          |
| -------- | ---------------------------------------------------------------------- |
| Plugins  | The app's plugins, what they require and their stores                  |
| Stores   | The values of every store, updated twice a second                      |
| Controls | The `settings` its plugins declare, except fields of the type `custom` |
| Storage  | What its plugins saved in `localStorage`. Deleting reloads the app     |

Values with a secret-looking name, such as `token`, `password` or `headers`, are shown
as `[hidden]`.

A plugin appears in Controls as soon as it declares `settings`. A field can reach a
nested value with a path, such as `property: "regions.footer"`.
