import type { Attachment } from "svelte/attachments";

/** Attachment that reports the element's content width whenever it changes. */
export function resizeWidth(
	callback: (width: number) => void,
): Attachment<HTMLElement> {
	return (node) => {
		if (typeof ResizeObserver === "undefined") return;
		let last: number | undefined;
		const report = (width: number) => {
			if (width === last || Number.isNaN(width)) return;
			last = width;
			callback(width);
		};
		// Read once now: a first report from the observer would change the height while it
		// is still measuring, which browsers report as a "ResizeObserver loop" error.
		report(Number.parseFloat(getComputedStyle(node).width));
		const observer = new ResizeObserver((entries) => {
			for (const entry of entries) report(entry.contentRect.width);
		});
		observer.observe(node);
		return () => observer.disconnect();
	};
}
