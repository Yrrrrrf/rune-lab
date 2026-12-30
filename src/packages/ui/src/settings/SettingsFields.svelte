<script lang="ts">
	import type { SettingsFieldSchema } from "rune-lab/core";
	import type { Component } from "svelte";
	import { getKernel, getT } from "../provider/context.ts";
	import type { SettingsSection } from "../provider/settings-sections.ts";
	import { fieldLabel, optionLabel } from "./labels.ts";

	let {
		fields = [],
		section,
		disabled = false,
		stores = getKernel().stores,
		onCommit,
	}: {
		fields?: SettingsFieldSchema[];
		section?: SettingsSection;
		disabled?: boolean;
		/** Where the fields read and write. Default: this app's stores. */
		stores?: { get(id: string): unknown };
		onCommit?: (fieldId: string, value: unknown) => void;
	} = $props();

	const t = getT();

	/** The object that holds the field's value. "regions.footer" is `footer` of the store's `regions`. */
	function locate(field: SettingsFieldSchema) {
		if (field.target?.type !== "store") return undefined;
		const pluginId =
			(field as { pluginId?: string }).pluginId ?? section?.pluginId ?? "";
		const path = field.target.property.split(".");
		const key = path.pop()!;
		let owner = stores.get(`rl:${pluginId}:${field.target.storeId}`) as
			| Record<string, unknown>
			| undefined;
		for (const step of path)
			owner = owner?.[step] as Record<string, unknown> | undefined;
		return owner && { owner, key };
	}

	function getValue(field: SettingsFieldSchema): unknown {
		const found = locate(field);
		return found?.owner[found.key];
	}

	function commitValue(field: SettingsFieldSchema, val: unknown) {
		const found = locate(field);
		if (found) {
			const { owner, key } = found;
			if (key === "current" && typeof owner.set === "function") owner.set(val);
			else owner[key] = val;
		}
		onCommit?.(field.id, val);
	}

	function handleInput(field: SettingsFieldSchema, event: Event) {
		const target = event.currentTarget as HTMLInputElement | HTMLSelectElement;
		let val: unknown;
		if (field.type === "toggle") {
			val = (target as HTMLInputElement).checked;
		} else if (field.type === "number" || field.type === "range") {
			val = Number(target.value);
		} else {
			val = target.value;
		}
		commitValue(field, val);
	}
</script>

<div class="grid grid-cols-1 gap-4">
	{#each fields as field (field.id)}
		<div class="flex flex-col w-full">
			{#if field.type !== "toggle"}
				<label
					class="label pb-1.5 font-medium text-sm text-base-content/80"
					for={field.id}
				>
					{fieldLabel(t, field)}
				</label>
			{/if}

			{#if field.type === "toggle"}
				<label
					class="label cursor-pointer justify-between py-2 px-1 rounded-lg hover:bg-base-200/50 transition-colors font-medium text-sm text-base-content/80"
					for={field.id}
				>
					{fieldLabel(t, field)}
					<input
						id={field.id}
						type="checkbox"
						class="toggle toggle-primary toggle-sm"
						checked={Boolean(getValue(field))}
						onchange={(e) => handleInput(field, e)}
						{disabled}
					/>
				</label>
			{:else if field.type === "select"}
				<select
					id={field.id}
					class="select select-sm w-full"
					value={String(getValue(field) ?? "")}
					onchange={(e) => handleInput(field, e)}
					{disabled}
				>
					{#each field.options?.(locate(field)?.owner) ?? [] as opt}
						<option value={opt.value}>{optionLabel(t, field, opt)}</option>
					{/each}
				</select>
			{:else if field.type === "text"}
				<input
					id={field.id}
					type="text"
					class="input input-sm w-full"
					value={String(getValue(field) ?? "")}
					oninput={(e) => handleInput(field, e)}
					{disabled}
				/>
			{:else if field.type === "number"}
				<input
					id={field.id}
					type="number"
					class="input input-sm w-full"
					value={Number(getValue(field) ?? 0)}
					oninput={(e) => handleInput(field, e)}
					min={field.min}
					max={field.max}
					step={field.step}
					{disabled}
				/>
			{:else if field.type === "range"}
				<div class="flex items-center gap-3 w-full">
					<input
						id={field.id}
						type="range"
						class="range range-primary range-xs flex-1"
						value={Number(getValue(field) ?? 0)}
						oninput={(e) => handleInput(field, e)}
						min={field.min ?? 0}
						max={field.max ?? 100}
						step={field.step ?? 1}
						{disabled}
					/>
					<span class="text-xs font-mono w-8 text-right">
						{String(getValue(field) ?? 0)}
					</span>
				</div>
			{:else if field.type === "color"}
				<div class="flex items-center gap-3">
					<input
						id={field.id}
						type="color"
						class="input p-0 w-10 h-8 cursor-pointer rounded"
						value={String(getValue(field) ?? "#000000")}
						oninput={(e) => handleInput(field, e)}
						{disabled}
					/>
					<span class="text-xs font-mono uppercase">
						{String(getValue(field) ?? "#000000")}
					</span>
				</div>
			{:else if field.type === "custom" && field.component}
				{const CustomComponent = $derived(
					field.component as Component<Record<string, unknown>>,
				)}
				<CustomComponent
					value={getValue(field)}
					commit={(val: unknown) => commitValue(field, val)}
					{disabled}
					metadata={field}
				/>
			{/if}
		</div>
	{/each}
</div>
