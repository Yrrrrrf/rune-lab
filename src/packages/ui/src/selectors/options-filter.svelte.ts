export interface SelectorGroup<T> {
	id: string;
	label: string;
	match: (option: T) => boolean;
}

interface OptionsFilterInput<T> {
	options: T[];
	groups: SelectorGroup<T>[];
	searchable: boolean | "auto";
	searchText?: (option: T) => string;
}

function defaultSearchText(option: unknown): string {
	if (option && typeof option === "object") {
		return Object.values(option)
			.filter((value) => typeof value === "string")
			.join(" ");
	}
	return String(option ?? "");
}

/** The search box and group tabs that every selector shares. */
export class OptionsFilter<T> {
	query: string = $state("");
	activeGroup: string = $state("all");
	#input: () => OptionsFilterInput<T>;

	constructor(input: () => OptionsFilterInput<T>) {
		this.#input = input;
	}

	get groups(): SelectorGroup<T>[] {
		return this.#input().groups;
	}

	get showSearch(): boolean {
		const { searchable, options } = this.#input();
		return searchable === "auto" ? options.length > 10 : searchable;
	}

	get matches(): T[] {
		const { options, searchText = defaultSearchText } = this.#input();
		const group = this.groups.find((g) => g.id === this.activeGroup);
		const query = this.query.trim().toLowerCase();
		return options.filter(
			(option) =>
				(!group || group.match(option)) &&
				(!query || searchText(option).toLowerCase().includes(query)),
		);
	}

	reset(): void {
		this.query = "";
		this.activeGroup = "all";
	}
}
