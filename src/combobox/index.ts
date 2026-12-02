// Ported from mui/base-ui packages/react/src/combobox/index.ts @ v1.9.0
export * as Combobox from './index.parts.js';
// Kept from base-ui-svelte, which exported the filter at the package root (see DIVERGENCES.md).
export { useComboboxFilter as useFilter } from '../base/react/combobox/root/utils/useFilter.js';

export type * from './types.js';

export type {
	Filter as ComboboxFilter,
	UseComboboxFilterOptions as ComboboxFilterOptions,
} from '../base/react/combobox/root/utils/useFilter.js';

export type {
	ComboboxPrimitiveValue,
	CreateComboboxItemsOptions,
} from '../base/react/combobox/items/createItems.js';
export type { ComboboxItemCollection } from '../base/react/combobox/items/itemCollection.js';

export * as ComboboxInputDataAttributes from '../base/react/combobox/input/ComboboxInputDataAttributes.js';
export * as ComboboxInputGroupDataAttributes from '../base/react/combobox/input-group/ComboboxInputGroupDataAttributes.js';
export * as ComboboxTriggerDataAttributes from '../base/react/combobox/trigger/ComboboxTriggerDataAttributes.js';
export * as ComboboxBackdropDataAttributes from '../base/react/combobox/backdrop/ComboboxBackdropDataAttributes.js';
export * as ComboboxPositionerCssVariables from '../base/react/combobox/positioner/ComboboxPositionerCssVars.js';
export * as ComboboxPositionerDataAttributes from '../base/react/combobox/positioner/ComboboxPositionerDataAttributes.js';
export * as ComboboxPopupDataAttributes from '../base/react/combobox/popup/ComboboxPopupDataAttributes.js';
export * as ComboboxArrowDataAttributes from '../base/react/combobox/arrow/ComboboxArrowDataAttributes.js';
export * as ComboboxItemDataAttributes from '../base/react/combobox/item/ComboboxItemDataAttributes.js';
export * as ComboboxItemIndicatorDataAttributes from '../base/react/combobox/item-indicator/ComboboxItemIndicatorDataAttributes.js';
export * as ComboboxClearDataAttributes from '../base/react/combobox/clear/ComboboxClearDataAttributes.js';
export * as ComboboxSeparatorDataAttributes from '../base/react/separator/SeparatorDataAttributes.js';
