import { DEV } from "esm-env";
import type { Attachment } from "svelte/attachments";

/** Attachment that moves an element to another place in the document (default: body). */
export function portal(
	target: string | HTMLElement = "body",
): Attachment<HTMLElement> {
	return (node) => {
		const parent =
			typeof target === "string" ? document.querySelector(target) : target;
		if (!parent) {
			if (DEV) console.warn(`portal target "${target}" not found in document.`);
			return;
		}
		parent.appendChild(node);
		return () => node.remove();
	};
}
