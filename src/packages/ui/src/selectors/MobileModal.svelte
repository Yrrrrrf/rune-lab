<script lang="ts" generics="T">
	import type { Snippet } from "svelte";
	import { getT } from "../provider/context.ts";
	import OptionsFilterBar from "./OptionsFilterBar.svelte";
	import {
		OptionsFilter,
		type SelectorGroup,
	} from "./options-filter.svelte.ts";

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
	const t = getT();

	const filter = new OptionsFilter<T>(() => ({
		options,
		groups,
		searchable,
		searchText,
	}));

	const gridClass = $derived.by(() => {
		const cols =
			columns === "auto" ? (options.length > 8 ? 2 : 1) : Math.min(columns, 2);
		return cols === 2 ? "grid grid-cols-2 gap-1" : "flex flex-col";
	});

	function closeModal() {
		modal?.close();
		filter.reset();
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
				class="p-4 bg-base-200 border-b border-base-300 flex justify-between items-center"
			>
				<h3 class="font-bold text-lg">
					{t("ui.modal.select_option", "Select Option")}
				</h3>
				<form method="dialog">
					<button
						type="submit"
						class="btn btn-sm btn-circle btn-ghost"
						onclick={() => filter.reset()}
					>
						✕
					</button>
				</form>
			</div>
			<OptionsFilterBar {filter} size="sm" class="p-2 pb-0" />
			<div class="max-h-[60vh] overflow-y-auto p-2">
				<ul class="menu bg-base-100 w-full p-0 {gridClass}" role="menu">
					{#each filter.matches as option}
						<li
							class="border-b border-base-100 last:border-0 {value === option
								? 'bg-base-200 rounded-btn font-medium'
								: ''}"
							role="menuitem"
						>
							<div
								role="button"
								tabindex="0"
								class="w-full text-start py-2.5 cursor-pointer hover:bg-base-200 px-3 transition-colors"
								onclick={closeModal}
								onkeydown={(e) =>
									(e.key === "Enter" || e.key === " ") && closeModal()
								}
							>
								{@render item(option)}
							</div>
						</li>
					{:else}
						<li
							class="col-span-full text-sm opacity-60 px-2 py-4 text-center pointer-events-none"
						>
							{t("ui.filter.no_matches", "No matches")}
						</li>
					{/each}
				</ul>
			</div>
		</div>
		<form method="dialog" class="modal-backdrop">
			<button type="submit" onclick={() => filter.reset()}>
				{t("ui.modal.close", "close")}
			</button>
		</form>
	</dialog>
</div>
