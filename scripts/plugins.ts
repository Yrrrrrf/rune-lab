// Plugins shipped in the published rune-lab package (core + ui always ship).
// NOTE: plugins depend on each other (observer uses layout) - prune with
// care. C24.3 hoisted the shared selector shell (Icon, ResourceSelector,
// AppSettingSelector) into `ui`, so i18n no longer needs layout just to
// reach it. palettes still requires it at runtime.
//   layout   - workspace layout + pretext text engine
//   palettes - commands / shortcuts / notifications / settings wiring
//   i18n     - languages + currencies engine
//   observer - full-shell inspector (takes over WorkspaceLayout)
//   explorer - (future) api explorer
export const PLUGINS = [
	"layout",
	"palettes",
	"i18n",
	"observer",
	"api",
	"corpo",
] as const;

export type PluginName = (typeof PLUGINS)[number];

export const PLUGIN_DEPS: Record<PluginName, readonly PluginName[]> = {
	api: [],
	corpo: ["layout", "palettes", "i18n", "api"],
	layout: [],
	palettes: ["layout"],
	i18n: [],
	observer: ["layout"],
} as const;
