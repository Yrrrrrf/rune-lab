/** How an item of a `ConfigStore` is shown. Text only, so a native `<option>` can use it. */
export interface PresentedItem {
	label: string;
	/** The key of the label's translation, unless `label` is translated already. */
	key?: string;
	/** A short leading glyph — an emoji, a flag, a currency symbol. */
	icon?: string;
	/** Secondary text, e.g. a key combo or a native-language name. */
	hint?: string;
}

export interface ItemPresenter<T, Id extends string = string> {
	id(item: T): Id;
	present(item: T): PresentedItem;
}

/** A `{value,label}` pair as consumed by a `select`-type settings field. */
export interface SelectOption {
	value: string;
	label: string;
	key?: string;
}

/** The `options` of a `select` field: everything its store has available. */
export function toOptions<T, Id extends string>(
	presenter: ItemPresenter<T, Id>,
): (store: unknown) => SelectOption[] {
	return (store) =>
		((store as { available?: T[] } | undefined)?.available ?? []).map(
			(item) => {
				const { label, key } = presenter.present(item);
				return { value: presenter.id(item), label, key };
			},
		);
}
