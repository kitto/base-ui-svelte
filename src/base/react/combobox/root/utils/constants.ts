// Ported from mui/base-ui packages/react/src/combobox/root/utils/constants.ts @ v1.9.0
export const NO_ACTIVE_VALUE = Symbol('none');
export const INITIAL_LAST_HIGHLIGHT: { value: any; index: number } = {
	value: NO_ACTIVE_VALUE,
	index: -1,
} as const;
