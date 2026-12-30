import type { Mark } from "./marks.ts";

/** Undo and redo for a list of marks that its owner holds. */
export class History {
	#past: Mark[][] = $state.raw([]);
	#future: Mark[][] = $state.raw([]);
	#read: () => Mark[];
	#write: (marks: Mark[]) => void;

	constructor(read: () => Mark[], write: (marks: Mark[]) => void) {
		this.#read = read;
		this.#write = write;
	}

	get canUndo(): boolean {
		return this.#past.length > 0;
	}

	get canRedo(): boolean {
		return this.#future.length > 0;
	}

	commit(marks: Mark[]): void {
		this.#past = [...this.#past, this.#read()];
		this.#future = [];
		this.#write(marks);
	}

	undo(): void {
		const previous = this.#past.at(-1);
		if (!previous) return;
		this.#past = this.#past.slice(0, -1);
		this.#future = [...this.#future, this.#read()];
		this.#write(previous);
	}

	redo(): void {
		const next = this.#future.at(-1);
		if (!next) return;
		this.#future = this.#future.slice(0, -1);
		this.#past = [...this.#past, this.#read()];
		this.#write(next);
	}
}
