import type {
	SelectOption,
	SettingsFieldSchema,
	Translator,
} from "rune-lab/core";

// A plugin declares its labels in English. Their translations are found by id.

export const sectionLabel = (
	t: Translator,
	section: { id: string; label: string },
): string => t(`settings.${section.id}`, section.label);

export const fieldLabel = (t: Translator, field: SettingsFieldSchema): string =>
	t(`settings.${field.id}`, field.label);

export const optionLabel = (
	t: Translator,
	field: SettingsFieldSchema,
	option: SelectOption,
): string =>
	t(option.key ?? `settings.${field.id}.${option.value}`, option.label);
