// Ported from mui/base-ui packages/react/src/floating-ui-react/utils/getEmptyRootContext.ts @ v1.9.0
import { PopupTriggerMap } from '../../utils/popups/popupTriggerMap.js';
import { FloatingRootStore } from '../components/FloatingRootStore.js';
import type { FloatingRootContext } from '../types.js';

export function getEmptyRootContext(): FloatingRootContext {
	return new FloatingRootStore({
		open: false,
		transitionStatus: undefined,
		floatingElement: null,
		referenceElement: null,
		triggerElements: new PopupTriggerMap(),
		floatingId: undefined,
		syncOnly: false,
		nested: false,
		onOpenChange: undefined,
	});
}
