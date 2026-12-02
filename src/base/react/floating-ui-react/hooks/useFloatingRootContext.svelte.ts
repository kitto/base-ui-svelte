// Ported from mui/base-ui packages/react/src/floating-ui-react/hooks/useFloatingRootContext.ts @ v1.9.0
// Svelte: options come through a getter. `generatedId` is the calling component's `$props.id()`.
import { untrack } from 'svelte';
import { isElement } from '@floating-ui/utils/dom';
import { useId } from '../../../utils/useId.js';
import { useIsoLayoutEffect } from '../../../utils/useIsoLayoutEffect.svelte.js';
import { PopupTriggerMap } from '../../utils/popups/popupTriggerMap.js';
import type { BaseUIChangeEventDetails } from '../../internals/createBaseUIEventDetails.js';
import { useFloatingParentNodeId } from '../components/FloatingTree.svelte.js';
import { FloatingRootStore } from '../components/FloatingRootStore.js';
import type { FloatingRootState as State } from '../components/FloatingRootStore.js';
import type { ReferenceType } from '../types.js';

export interface UseFloatingRootContextOptions {
	open?: boolean | undefined;
	onOpenChange?(open: boolean, eventDetails: BaseUIChangeEventDetails<string>): void;
	elements?:
		| {
				reference?: ReferenceType | null | undefined;
				floating?: HTMLElement | null | undefined;
		  }
		| undefined;
}

export function useFloatingRootContext(
	getOptions: () => UseFloatingRootContextOptions,
	generatedId?: string,
): FloatingRootStore {
	const floatingId = useId(undefined, undefined, generatedId);
	const nested = useFloatingParentNodeId() != null;

	const initial = untrack(getOptions);
	const initialElements = initial.elements ?? {};

	if (process.env.NODE_ENV !== 'production') {
		const optionDomReference = initialElements.reference;
		if (optionDomReference && !isElement(optionDomReference)) {
			console.error(
				'Cannot pass a virtual element to the `elements.reference` option,',
				'as it must be a real DOM element. Use `context.setPositionReference()`',
				'instead.',
			);
		}
	}

	const store = new FloatingRootStore({
		open: initial.open ?? false,
		transitionStatus: undefined,
		onOpenChange: initial.onOpenChange,
		referenceElement: initialElements.reference ?? null,
		floatingElement: initialElements.floating ?? null,
		triggerElements: new PopupTriggerMap(),
		floatingId,
		syncOnly: false,
		nested,
	});

	useIsoLayoutEffect(
		() => {
			const { open = false, elements = {} } = getOptions();
			const valuesToSync = { open, floatingId } as Pick<
				State,
				'open' | 'floatingId' | 'referenceElement' | 'domReferenceElement' | 'floatingElement'
			>;

			if (elements.reference !== undefined) {
				valuesToSync.referenceElement = elements.reference;
				valuesToSync.domReferenceElement = isElement(elements.reference)
					? elements.reference
					: null;
			}

			if (elements.floating !== undefined) {
				valuesToSync.floatingElement = elements.floating;
			}

			store.update(valuesToSync);
		},
		() => {
			const { open = false, elements = {} } = getOptions();
			return [open, elements.reference, elements.floating];
		},
	);

	store.context.onOpenChange = (open, eventDetails) =>
		getOptions().onOpenChange?.(open, eventDetails);
	store.context.nested = nested;

	return store;
}
