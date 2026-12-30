<script lang="ts">
	import { getT } from "rune-lab/ui";
	import { SIZES } from "./brush.svelte.ts";
	import { getBrushStore } from "./context.ts";
	import { History } from "./history.svelte.ts";
	import MarkShape from "./MarkShape.svelte";
	import {
		isFreehand,
		type Mark,
		moveMark,
		newId,
		type Point,
	} from "./marks.ts";
	import PaintToolbar from "./PaintToolbar.svelte";
	import { renderImage } from "./render-image.ts";

	let {
		src,
		alt,
		marks = $bindable([]),
		readonly = false,
		crossorigin,
		fileName = "image.png",
		class: className = "",
	}: {
		src: string;
		alt: string;
		/** Plain data, so an app can save it and give it back. */
		marks?: Mark[];
		/** Shows the marks without the tools. */
		readonly?: boolean;
		/** Saving an image of another site needs "anonymous" and that site's permission (CORS). */
		crossorigin?: "anonymous" | "use-credentials";
		/** The name of the saved image. */
		fileName?: string;
		class?: string;
	} = $props();

	const brush = getBrushStore();
	const t = getT();
	const history = new History(
		() => marks,
		(next) => {
			marks = next;
		},
	);

	let image = $state<HTMLImageElement>();
	let canvas = $state<SVGSVGElement>();
	let width = $state(0);
	let height = $state(0);
	let selectedId = $state<string>();
	let saveFailed = $state(false);
	/** The mark being drawn or moved. It joins `marks` when the pointer is released. */
	let draft = $state.raw<Mark>();
	let grabbedAt: Point | undefined;
	let field = $state<HTMLInputElement>();
	let writing = $state.raw<{ at: Point; fontSize: number }>();

	const selected = $derived(marks.find(({ id }) => id === selectedId));
	const lineWidth = $derived(Math.max(width, height) * SIZES[brush.size]);
	const shown = $derived.by(() => {
		if (!draft) return marks;
		const { id } = draft;
		const isNew = !marks.some((mark) => mark.id === id);
		return isNew
			? [...marks, draft]
			: marks.map((mark) => (mark.id === id ? draft! : mark));
	});
	const steps = $derived(shown.filter(({ kind }) => kind === "step"));

	/** Image pixels per screen pixel. */
	const scale = () => width / canvas!.getBoundingClientRect().width;

	function pointOf(event: PointerEvent): Point {
		const box = canvas!.getBoundingClientRect();
		const round = (value: number) => Math.round(value * 10) / 10;
		return [
			round((event.clientX - box.left) * scale()),
			round((event.clientY - box.top) * scale()),
		];
	}

	function replace(mark: Mark) {
		history.commit(marks.map((old) => (old.id === mark.id ? mark : old)));
	}

	function start(event: PointerEvent) {
		if (readonly || event.button !== 0 || !event.isPrimary) return;
		if (writing) {
			field?.blur(); // a click outside the text field finishes it
			return;
		}
		const at = pointOf(event);
		if (brush.tool === "select") {
			const hit = (event.target as Element).closest<SVGGElement>("[data-mark]");
			selectedId = hit?.dataset.mark;
			grabbedAt = selected && at;
			draft = selected;
		} else {
			const kind = brush.tool;
			const mark = { id: newId(), kind, color: brush.color, width: lineWidth };
			if (kind === "text") {
				writing = { at, fontSize: (lineWidth * 5) / scale() };
				return;
			}
			if (kind === "step") {
				history.commit([...marks, { ...mark, points: [at] }]);
				return;
			}
			draft = { ...mark, points: [at, at] };
		}
		if (draft) canvas?.setPointerCapture(event.pointerId);
	}

	function move(event: PointerEvent) {
		if (!draft) return;
		const at = pointOf(event);
		if (grabbedAt) {
			if (selected)
				draft = moveMark(selected, at[0] - grabbedAt[0], at[1] - grabbedAt[1]);
		} else if (isFreehand(draft.kind)) {
			const [x, y] = draft.points.at(-1)!;
			if (Math.hypot(at[0] - x, at[1] - y) > draft.width / 3)
				draft = { ...draft, points: [...draft.points, at] };
		} else {
			draft = { ...draft, points: [draft.points[0], at] };
		}
	}

	function end() {
		if (!draft) return;
		const mark = draft;
		const isMove = grabbedAt !== undefined;
		cancel();
		if (isMove) {
			if (mark !== selected) replace(mark);
			return;
		}
		const [[ax, ay], [bx, by]] = [mark.points[0], mark.points.at(-1)!];
		// A click without a drag is a dot with a pen, and nothing with a shape.
		if (!isFreehand(mark.kind) && Math.hypot(bx - ax, by - ay) < mark.width)
			return;
		history.commit([...marks, mark]);
	}

	function cancel() {
		draft = undefined;
		grabbedAt = undefined;
	}

	function finishText(text: string) {
		if (!writing) return; // Enter removes the field, which also blurs it
		const { at } = writing;
		writing = undefined;
		if (!text.trim()) return;
		history.commit([
			...marks,
			{
				id: newId(),
				kind: "text",
				color: brush.color,
				width: lineWidth,
				points: [at],
				text: text.trim(),
			},
		]);
	}

	function deleteSelected() {
		if (!selected) return;
		history.commit(marks.filter((mark) => mark !== selected));
		selectedId = undefined;
	}

	const ARROWS: Record<string, Point> = {
		ArrowLeft: [-1, 0],
		ArrowRight: [1, 0],
		ArrowUp: [0, -1],
		ArrowDown: [0, 1],
	};

	function press(event: KeyboardEvent) {
		const key = event.key.toLowerCase();
		if (event.ctrlKey || event.metaKey) {
			if (key === "z" && !event.shiftKey) history.undo();
			else if (key === "y" || key === "z") history.redo();
			else return;
		} else if (key === "delete" || key === "backspace") {
			deleteSelected();
		} else if (key === "escape" && (draft || selected)) {
			cancel();
			selectedId = undefined;
		} else if (selected && event.key in ARROWS) {
			const [x, y] = ARROWS[event.key];
			replace(moveMark(selected, x * lineWidth, y * lineWidth));
		} else return;
		event.preventDefault();
		event.stopPropagation();
	}

	/** The image with its marks, as a PNG in full size. */
	export async function toBlob(): Promise<Blob> {
		if (!image || !canvas || !width)
			throw new Error("The image has not loaded.");
		return await renderImage(image, canvas);
	}

	async function save() {
		saveFailed = false;
		try {
			const url = URL.createObjectURL(await toBlob());
			const link = document.createElement("a");
			link.href = url;
			link.download = fileName;
			link.click();
			setTimeout(() => URL.revokeObjectURL(url), 1000);
		} catch {
			saveFailed = true;
		}
	}
</script>

<div class={["flex flex-col gap-2", className]}>
	{#if !readonly}
		<PaintToolbar
			{history}
			hasMarks={marks.length > 0}
			hasSelection={selected !== undefined}
			onTool={(tool) => {
				brush.tool = tool;
				selectedId = undefined;
			}}
			onColor={(color) => {
				brush.color = color;
				if (selected) replace({ ...selected, color });
			}}
			onSize={(size) => {
				brush.size = size;
				if (selected) replace({ ...selected, width: lineWidth });
			}}
			onDelete={deleteSelected}
			onClear={() => history.commit([])}
			onSave={save}
		/>
		{#if saveFailed}
			<p role="alert" class="text-sm text-error">
				{t("paint.save_failed", "Could not save the image")}
			</p>
		{/if}
	{/if}
	<div class="relative w-fit max-w-full overflow-hidden" dir="ltr">
		<img
			bind:this={image}
			bind:naturalWidth={width}
			bind:naturalHeight={height}
			{src}
			{alt}
			{crossorigin}
			draggable="false"
			class="block h-auto max-w-full"
		/>
		{#if width > 0}
			<!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions -->
			<svg
				bind:this={canvas}
				viewBox="0 0 {width} {height}"
				role={readonly ? "presentation" : "application"}
				aria-label={readonly ? undefined : t("paint.canvas", "Drawing area")}
				tabindex={readonly ? undefined : 0}
				class={[
					"absolute inset-0 size-full select-none",
					readonly && "pointer-events-none",
					!readonly && brush.tool !== "select" && "cursor-crosshair",
				]}
				style:touch-action={readonly ? undefined : "none"}
				onpointerdown={start}
				onpointermove={move}
				onmousedown={(event) => {
					// The press would take the focus from the text field it just opened.
					if (brush.tool === "text") event.preventDefault();
				}}
				onpointerup={end}
				onpointercancel={cancel}
				onkeydown={press}
			>
				{#each shown as mark (mark.id)}
					<MarkShape
						{mark}
						step={steps.indexOf(mark) + 1}
						selected={!readonly && mark.id === selectedId}
					/>
				{/each}
			</svg>
		{/if}
		{#if writing}
			<input
				bind:this={field}
				{@attach (input) => input.focus()}
				type="text"
				dir="auto"
				class="absolute -translate-y-1/2 border border-dashed border-primary bg-base-100/80 px-1 font-bold outline-none"
				style:left="{(writing.at[0] / width) * 100}%"
				style:top="{(writing.at[1] / height) * 100}%"
				style:font-size="{Math.max(writing.fontSize, 12)}px"
				style:color={brush.color}
				placeholder={t("paint.text_placeholder", "Type here...")}
				aria-label={t("paint.tool.text", "Text")}
				onblur={(event) => finishText(event.currentTarget.value)}
				onkeydown={(event) => {
					event.stopPropagation();
					if (event.key === "Enter" && !event.isComposing)
						finishText(event.currentTarget.value);
					if (event.key === "Escape") writing = undefined;
				}}
			/>
		{/if}
	</div>
</div>
