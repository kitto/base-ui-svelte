// Ported from mui/base-ui packages/react/src/floating-ui-react/hooks/useSyncedFloatingRootContext.ts @ v1.9.0
// Svelte: options come through a getter except the stores, which are fixed for the caller's life.
import { untrack } from 'svelte';
import { isElement } from '@floating-ui/utils/dom';
import type { ReactStore } from '../../../utils/store/index.js';
import { useIsoLayoutEffect } from '../../../utils/useIsoLayoutEffect.svelte.js';
import type { BaseUIChangeEventDetails } from '../../types/index.js';
import type {
	PopupStoreContext,
	PopupStoreSelectors,
	PopupStoreState,
} from '../../utils/popups/store.js';
import type { FloatingRootState, FloatingRootStore } from '../components/FloatingRootStore.js';

/**
 * Narrowed to the store members this hook uses so consumers do not need to provide
 * unrelated store capabilities.
 */
export type SyncedFloatingRootContextStore<State extends PopupStoreState<unknown>> = Pick<
	ReactStore<Readonly<State>, PopupStoreContext<never>, PopupStoreSelectors>,
	'context' | 'state' | 'useState' | 'useSyncedValue'
>;

export interface UseSyncedFloatingRootContextOptions<
	State extends PopupStoreState<unknown>,
	OpenChangeEventDetails extends BaseUIChangeEventDetails<string>,
> {
	popupStore: SyncedFloatingRootContextStore<State>;
	/**
	 * Whether the Popup element is passed to Floating UI as the floating element instead of the default Positioner.
	 */
	treatPopupAsFloatingElement?: boolean | undefined;
	floatingRootContext: FloatingRootStore;
	floatingId: string | undefined;
	nested: boolean;
	onOpenChange(open: boolean, eventDetails: OpenChangeEventDetails): void;
}

/**
 * Keeps the provided FloatingRootStore in sync with the provided PopupStore.
 */
export function useSyncedFloatingRootContext<
	State extends PopupStoreState<unknown>,
	OpenChangeEventDetails extends BaseUIChangeEventDetails<string>,
>(
	getOptions: () => UseSyncedFloatingRootContextOptions<State, OpenChangeEventDetails>,
): FloatingRootStore {
	const { popupStore, floatingRootContext: store } = untrack(getOptions);

	const open = () => popupStore.useState('open');
	const referenceElement = () => popupStore.useState('activeTriggerElement');
	const floatingElement = () =>
		popupStore.useState(
			getOptions().treatPopupAsFloatingElement ? 'popupElement' : 'positionerElement',
		);

	popupStore.useSyncedValue('floatingId', () => getOptions().floatingId as State['floatingId']);

	useIsoLayoutEffect(
		() => {
			const valuesToSync = {
				open: open(),
				floatingId: getOptions().floatingId,
				referenceElement: referenceElement(),
				floatingElement: floatingElement(),
			} as Pick<
				FloatingRootState,
				| 'open'
				| 'floatingId'
				| 'referenceElement'
				| 'floatingElement'
				| 'domReferenceElement'
				| 'positionReference'
			>;

			if (isElement(valuesToSync.referenceElement)) {
				valuesToSync.domReferenceElement = valuesToSync.referenceElement;
			}

			if (store.state.positionReference === store.state.referenceElement) {
				valuesToSync.positionReference = valuesToSync.referenceElement;
			}

			store.update(valuesToSync);
		},
		() => [open(), getOptions().floatingId, referenceElement(), floatingElement()],
	);

	// Keep non-reactive context values fresh for interactions that call `store.setOpen`.
	store.context.onOpenChange = (nextOpen, eventDetails) =>
		getOptions().onOpenChange(nextOpen, eventDetails as OpenChangeEventDetails);
	$effect.pre(() => {
		store.context.nested = getOptions().nested;
	});

	return store;
}
