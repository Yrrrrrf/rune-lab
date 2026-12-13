<script lang="ts" generics="T">
import type { Snippet } from "svelte";
import { getT } from "../provider/context.ts";
import type { SelectorGroup } from "./DesktopDropdown.svelte";

let {
	options,
	value,
	item,
	triggerLabel,
	columns = "auto",
	searchable = "auto",
	groups = [],
	searchText,
}: {
	options: T[];
	value: T;
	item: Snippet<[T]>;
	triggerLabel: Snippet<[T]>;
	columns?: 1 | 2 | 3 | "auto";
	searchable?: boolean | "auto";
	groups?: SelectorGroup<T>[];
	searchText?: (option: T) => string;
} = $props();

let modal = $state<HTMLDialogElement>();
let query = $state("");
let activeGroup = $state<string>("all");
const t = getT();

const showSearch = $derived(
	searchable === true || (searchable === "auto" && options.length > 10),
);

function defaultSearchText(opt: T): string {
	if (opt && typeof opt === "object") {
		return Object.values(opt as Record<string, unknown>)
			.filter((v) => typeof v === "string")
			.join(" ");
	}
	return String(opt ?? "");
}

const filteredOptions = $derived.by(() => {
	let list = options;
	if (activeGroup !== "all") {
		const grp = groups.find((g) => g.id === activeGroup);
		if (grp) list = list.filter(grp.match);
	}
	const q = query.trim().toLowerCase();
	if (q) {
		list = list.filter((opt) =>
			(searchText ? searchText(opt) : defaultSearchText(opt))
				.toLowerCase()
				.includes(q),
		);
	}
	return list;
});

const gridClass = $derived.by(() => {
	const cols =
		columns === "auto" ? (options.length > 8 ? 2 : 1) : Math.min(columns, 2);
	return cols === 2 ? "grid grid-cols-2 gap-1" : "flex flex-col";
});

function closeModal() {
	modal?.close();
	query = "";
	activeGroup = "all";
}
</script>

<div class="md:hidden inline-block">
  <button
    type="button"
    class="btn btn-ghost btn-sm m-1 h-auto min-h-[2rem] px-2"
    aria-haspopup="dialog"
    onclick={() => modal?.showModal()}
  >
    <span class="flex items-center gap-2">
      {@render triggerLabel(value)}
    </span>
  </button>

  <dialog bind:this={modal} class="modal modal-bottom sm:modal-middle">
    <div class="modal-box p-0 overflow-hidden">
      <div
        class="p-4 bg-base-200 border-b border-base-300 flex justify-between items-center">
        <h3
          class="font-bold text-lg">{t("ui.modal.select_option", "Select Option")}</h3>
        <form method="dialog">
          <button class="btn btn-sm btn-circle btn-ghost" onclick={() => { query = ""; activeGroup = "all"; }}>✕</button>
        </form>
      </div>
      {#if showSearch || groups.length > 0}
        <div class="p-2 pb-0 flex flex-col gap-1.5">
          {#if showSearch}
            <input
              bind:value={query}
              type="search"
              placeholder="Filter..."
              aria-label="Filter options"
              class="input input-sm input-bordered w-full"
            />
          {/if}
          {#if groups.length > 0}
            <div role="tablist" class="tabs tabs-box tabs-sm">
              <button
                type="button"
                role="tab"
                aria-selected={activeGroup === "all"}
                class="tab {activeGroup === 'all' ? 'tab-active' : ''}"
                onclick={() => (activeGroup = "all")}
              >
                All
              </button>
              {#each groups as grp}
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeGroup === grp.id}
                  class="tab {activeGroup === grp.id ? 'tab-active' : ''}"
                  onclick={() => (activeGroup = grp.id)}
                >
                  {grp.label}
                </button>
              {/each}
            </div>
          {/if}
        </div>
      {/if}
      <div class="max-h-[60vh] overflow-y-auto p-2">
        <ul class="menu bg-base-100 w-full p-0 {gridClass}" role="menu">
          {#each filteredOptions as option}
            <li class="border-b border-base-100 last:border-0 {value === option ? 'bg-base-200 rounded-btn font-medium' : ''}" role="menuitem">
              <div
                role="button"
                tabindex="0"
                class="w-full text-left py-2.5 cursor-pointer hover:bg-base-200 px-3 transition-colors"
                onclick={closeModal}
                onkeydown={(e) => (e.key === "Enter" || e.key === " ") && closeModal()}
              >
                {@render item(option)}
              </div>
            </li>
          {:else}
            <li class="col-span-full text-sm opacity-60 px-2 py-4 text-center pointer-events-none">
              No matches
            </li>
          {/each}
        </ul>
      </div>
    </div>
    <form method="dialog" class="modal-backdrop">
      <button onclick={() => { query = ""; activeGroup = "all"; }}>{t("ui.modal.close", "close")}</button>
    </form>
  </dialog>
</div>
