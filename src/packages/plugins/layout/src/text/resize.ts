import type { Attachment } from "svelte/attachments";

/** Attachment that reports the element's content width whenever it changes. */
export function resizeWidth(
	callback: (width: number) => void,
): Attachment<HTMLElement> {
	return (node) => {
		if (typeof ResizeObserver === "undefined") return;
		const observer = new ResizeObserver((entries) => {
			for (const entry of entries) callback(entry.contentRect.width);
		});
		observer.observe(node);
		return () => observer.disconnect();
	};
}
