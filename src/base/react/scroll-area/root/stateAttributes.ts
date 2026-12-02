// Ported from mui/base-ui packages/react/src/scroll-area/root/stateAttributes.ts @ v1.9.0
import type { StateAttributesMapping } from '../../../../internal/render.js';
import type { ScrollAreaRootState } from '../../../../scroll-area/types.js';
import * as ScrollAreaRootDataAttributes from './ScrollAreaRootDataAttributes.js';

const attr = (name: string) => (value: boolean) => (value ? { [name]: '' } : null);

export const scrollAreaStateAttributesMapping: StateAttributesMapping<ScrollAreaRootState> = {
	hasOverflowX: attr(ScrollAreaRootDataAttributes.hasOverflowX),
	hasOverflowY: attr(ScrollAreaRootDataAttributes.hasOverflowY),
	overflowXStart: attr(ScrollAreaRootDataAttributes.overflowXStart),
	overflowXEnd: attr(ScrollAreaRootDataAttributes.overflowXEnd),
	overflowYStart: attr(ScrollAreaRootDataAttributes.overflowYStart),
	overflowYEnd: attr(ScrollAreaRootDataAttributes.overflowYEnd),
	cornerHidden: () => null,
};
