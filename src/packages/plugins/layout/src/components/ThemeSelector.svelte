<script lang="ts">
import { ResourceSelector } from "rune-lab/ui";
import { getThemeStore } from "../plugin.ts";
import { themeLabel } from "../theme-presenter.ts";
import ThemeSwatch from "./ThemeSwatch.svelte";

const themeStore = getThemeStore();
</script>

<ResourceSelector
  store={themeStore}
  idKey="name"
  tooltip={themeLabel(String(themeStore.current))}
>
  {#snippet triggerLabel(active: any)}
    <div class="flex items-center gap-2">
      <ThemeSwatch name={active.name} />
    </div>
  {/snippet}

  {#snippet item(t: any)}
    <button
      class="flex items-center gap-3 w-full"
      aria-current={themeStore.current === t.name ? "true" : undefined}
      aria-pressed={themeStore.current === t.name}
      onclick={() => themeStore.set(t.name)}
    >
      <ThemeSwatch name={t.name} />
      <span class="flex-grow text-left whitespace-nowrap">{themeLabel(t.name)}</span>
    </button>
  {/snippet}
</ResourceSelector>
