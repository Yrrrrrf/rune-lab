<script lang="ts">
	import { RichText, StatusbarOverflow, Text } from "rune-lab/layout";
	import { type Mark, Paint } from "rune-lab/paint";
	import { getRegistryStore, getToastStore } from "rune-lab/palettes";
	import { MiddleCut } from "rune-lab/ui";
	import picture from "../../lib/assets/img/rune.png";

	const registry = getRegistryStore();
	const toasts = getToastStore();

	let width = $state(420);
	let clamping = $state(2);
	let marks = $state.raw<Mark[]>([]);

	const story =
		"Pretext measures every line before it is painted, so this paragraph knows how tall it is at any width. Drag the slider and watch the lines change.";
	const body = "16px sans-serif";
	const rich = [
		{ text: "Ship it with ", font: body },
		{ text: "@maya", font: "700 12px sans-serif", break: "never" as const },
		{ text: " before Friday, and ", font: body },
		{ text: "please read the notes", font: "italic 700 16px serif" },
		{ text: " about the new status bar first.", font: body },
	];
	const items = [
		"Deploy",
		"Main branch",
		"3 warnings",
		"Line 42",
		"UTF-8",
		"TypeScript",
	].map((label) => ({
		id: label,
		label,
		onClick: () => toasts.info(label),
	}));
</script>

<svelte:head>
	<title>Showcase</title>
</svelte:head>

<main class="mx-auto flex max-w-3xl flex-col gap-8 p-8">
	<h1 class="text-2xl font-semibold">Showcase</h1>

	<section class="flex flex-wrap gap-2" aria-label="Windows">
		<button
			type="button"
			class="btn btn-primary btn-sm"
			onclick={() => registry.open("settings", "general")}
		>
			Settings
		</button>
		<button
			type="button"
			class="btn btn-sm"
			onclick={() => registry.open("settings", "shortcuts")}
		>
			Shortcuts
		</button>
		<button
			type="button"
			class="btn btn-sm"
			onclick={() => registry.open("commands")}
		>
			Commands
		</button>
	</section>

	<section class="flex flex-wrap gap-6" aria-label="Text size">
		<label class="flex items-center gap-2 text-sm">
			Width
			<input
				type="range"
				class="range range-xs"
				min="120"
				max="680"
				bind:value={width}
			/>
			<span class="w-12 font-mono">{width}</span>
		</label>
		<label class="flex items-center gap-2 text-sm">
			Lines
			<input
				type="number"
				class="input input-xs w-16"
				min="1"
				max="9"
				bind:value={clamping}
			/>
		</label>
	</section>

	<div class="flex max-w-full flex-col gap-6" style:width="{width}px">
		<section>
			<h2 class="mb-2 text-sm font-semibold">Text</h2>
			<Text content={story} lineHeight={24} {clamping} expandable />
		</section>
		<section>
			<h2 class="mb-2 text-sm font-semibold">RichText</h2>
			<RichText items={rich} lineHeight={28} {clamping} />
		</section>
		<section>
			<h2 class="mb-2 text-sm font-semibold">MiddleCut</h2>
			<MiddleCut
				text="https://api.example.com/v2/customers/42/health"
				class="font-mono text-sm"
			/>
		</section>
		<section>
			<h2 class="mb-2 text-sm font-semibold">Status bar</h2>
			<div class="h-8 overflow-hidden rounded-field bg-base-200 px-2">
				<StatusbarOverflow {items} />
			</div>
		</section>
	</div>

	<section>
		<h2 class="mb-2 text-sm font-semibold">Paint</h2>
		<Paint src={picture} alt="The Rune Lab logo" bind:marks />
	</section>
</main>
