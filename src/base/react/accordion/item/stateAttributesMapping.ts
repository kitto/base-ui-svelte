// Ported from mui/base-ui packages/react/src/accordion/item/stateAttributesMapping.ts @ v1.9.0
import type { StateAttributesMapping } from '../../internals/getStateAttributesProps.js';
import { collapsibleOpenStateMapping as baseMapping } from '../../utils/collapsibleOpenStateMapping.js';
import type { AccordionItemState } from '../../../../accordion/types.js';
import { transitionStatusMapping } from '../../internals/stateAttributesMapping.js';
import * as AccordionItemDataAttributes from './AccordionItemDataAttributes.js';

export const accordionStateAttributesMapping: StateAttributesMapping<AccordionItemState> = {
	...baseMapping,
	index: (value) => ({ [AccordionItemDataAttributes.index]: String(value) }),
	...transitionStatusMapping,
	value: () => null,
};
