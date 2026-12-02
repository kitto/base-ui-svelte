// Ported from mui/base-ui packages/react/src/utils/collapsibleOpenStateMapping.ts @ v1.9.0
import type { StateAttributesMapping } from '../internals/getStateAttributesProps.js';
import * as CollapsiblePanelDataAttributes from '../collapsible/panel/CollapsiblePanelDataAttributes.js';
import * as CollapsibleTriggerDataAttributes from '../collapsible/trigger/CollapsibleTriggerDataAttributes.js';

const PANEL_OPEN_HOOK = {
	[CollapsiblePanelDataAttributes.open]: '',
};

const PANEL_CLOSED_HOOK = {
	[CollapsiblePanelDataAttributes.closed]: '',
};

export const triggerOpenStateMapping: StateAttributesMapping<{
	open: boolean;
}> = {
	open(value) {
		if (value) {
			return {
				[CollapsibleTriggerDataAttributes.panelOpen]: '',
			};
		}
		return null;
	},
};

export const collapsibleOpenStateMapping = {
	open(value) {
		if (value) {
			return PANEL_OPEN_HOOK;
		}
		return PANEL_CLOSED_HOOK;
	},
} satisfies StateAttributesMapping<{
	open: boolean;
}>;
