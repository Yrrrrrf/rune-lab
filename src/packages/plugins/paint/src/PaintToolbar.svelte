<script lang="ts">
	import { getT, Icon } from "rune-lab/ui";
	import { SIZES, type Size, type Tool, TOOLS } from "./brush.svelte.ts";
	import { getBrushStore } from "./context.ts";
	import type { History } from "./history.svelte.ts";

	let {
		history,
		hasMarks,
		hasSelection,
		onColor,
		onSize,
		onTool,
		onDelete,
		onClear,
		onSave,
	}: {
		history: History;
		hasMarks: boolean;
		hasSelection: boolean;
		onColor: (color: string) => void;
		onSize: (size: Size) => void;
		onTool: (tool: Tool) => void;
		onDelete: () => void;
		onClear: () => void;
		onSave: () => void;
	} = $props();

	const brush = getBrushStore();
	const t = getT();

	const tools: Record<Tool, { icon: string; label: string }> = {
		select: {
			icon: "lucide:mouse-pointer-2",
			label: t("paint.tool.select", "Select and move"),
		},
		pen: { icon: "lucide:pencil", label: t("paint.tool.pen", "Pen") },
		highlighter: {
			icon: "lucide:highlighter",
			label: t("paint.tool.highlighter", "Highlighter"),
		},
		line: { icon: "lucide:minus", label: t("paint.tool.line", "Line") },
		arrow: {
			icon: "lucide:move-up-right",
			label: t("paint.tool.arrow", "Arrow"),
		},
		rectangle: {
			icon: "lucide:square",
			label: t("paint.tool.rectangle", "Rectangle"),
		},
		ellipse: {
			icon: "lucide:circle",
			label: t("paint.tool.ellipse", "Ellipse"),
		},
		text: { icon: "lucide:type", label: t("paint.tool.text", "Text") },
		step: { icon: "lucide:hash", label: t("paint.tool.step", "Number") },
		hide: { icon: "lucide:eye-off", label: t("paint.tool.hide", "Cover") },
	};
	const colors = [
		{ value: "#ef4444", label: t("paint.color.red", "Red") },
		{ value: "#facc15", label: t("paint.color.yellow", "Yellow") },
		{ value: "#22c55e", label: t("paint.color.green", "Green") },
		{ value: "#3b82f6", label: t("paint.color.blue", "Blue") },
		{ value: "#000000", label: t("paint.color.black", "Black") },
		{ value: "#ffffff", label: t("paint.color.white", "White") },
	];
	const sizes: Record<Size, string> = {
		small: t("paint.size.small", "Thin"),
		medium: t("paint.size.medium", "Medium"),
		large: t("paint.size.large", "Thick"),
	};
	const actions = $derived([
		{
			icon: "lucide:undo-2",
			label: t("paint.undo", "Undo"),
			enabled: history.canUndo,
			run: () => history.undo(),
		},
		{
			icon: "lucide:redo-2",
			label: t("paint.redo", "Redo"),
			enabled: history.canRedo,
			run: () => history.redo(),
		},
		{
			icon: "lucide:trash-2",
			label: t("paint.delete", "Delete mark"),
			enabled: hasSelection,
			run: onDelete,
		},
		{
			icon: "lucide:eraser",
			label: t("paint.clear", "Clear all"),
			enabled: hasMarks,
			run: onClear,
		},
		{
			icon: "lucide:download",
			label: t("paint.save", "Save image"),
			enabled: true,
			run: onSave,
		},
	]);
</script>

<div
	role="toolbar"
	aria-label={t("paint.toolbar", "Drawing tools")}
	class="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-box bg-base-200 p-2"
>
	<div class="flex flex-wrap gap-1">
		{#each TOOLS as id (id)}
			<button
				type="button"
				class={[
					"btn btn-square btn-sm",
					brush.tool === id ? "btn-primary" : "btn-ghost",
				]}
				title={tools[id].label}
				aria-label={tools[id].label}
				aria-pressed={brush.tool === id}
				onclick={() => onTool(id)}
			>
				<Icon name={tools[id].icon} class="text-base" />
			</button>
		{/each}
	</div>
	<div class="flex items-center gap-1">
		{#each colors as { value, label } (value)}
			<button
				type="button"
				class={[
					"size-6 cursor-pointer rounded-full border border-base-content/30",
					brush.color === value && "outline-2 outline-offset-2 outline-primary",
				]}
				style:background={value}
				title={label}
				aria-label={label}
				aria-pressed={brush.color === value}
				onclick={() => onColor(value)}
			></button>
		{/each}
		<input
			type="color"
			class="ms-1 size-7 cursor-pointer"
			title={t("paint.color.custom", "Custom color")}
			aria-label={t("paint.color.custom", "Custom color")}
			value={brush.color}
			onchange={(event) => onColor(event.currentTarget.value)}
		/>
	</div>
	<div class="flex gap-1">
		{#each Object.keys(SIZES) as Size[] as id, i (id)}
			<button
				type="button"
				class={[
					"btn btn-square btn-sm",
					brush.size === id ? "btn-primary" : "btn-ghost",
				]}
				title={sizes[id]}
				aria-label={sizes[id]}
				aria-pressed={brush.size === id}
				onclick={() => onSize(id)}
			>
				<span
					class="w-4 rounded-full bg-current"
					style:height="{2 + i * 2}px"
				></span>
			</button>
		{/each}
	</div>
	<div class="ms-auto flex gap-1">
		{#each actions as { icon, label, enabled, run } (icon)}
			<button
				type="button"
				class="btn btn-ghost btn-square btn-sm"
				title={label}
				aria-label={label}
				disabled={!enabled}
				onclick={run}
			>
				<Icon name={icon} class="text-base" />
			</button>
		{/each}
	</div>
</div>
