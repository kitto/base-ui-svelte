// Ported from mui/base-ui packages/react/src/collapsible/root/useCollapsibleRoot.ts @ v1.9.0
// Svelte: parameters are read through a getter and the result exposes reactive getters.
// `generatedId` is the calling component's `$props.id()`. Call during component init.
import { useControlled } from '../../../utils/useControlled.svelte.js';
import { useBaseUiId } from '../../internals/useBaseUiId.js';
import { createChangeEventDetails } from '../../internals/createBaseUIEventDetails.js';
import { REASONS } from '../../internals/reasons.js';
import type { TransitionStatus } from '../../internals/useTransitionStatus.svelte.js';
import { useTransitionStatus } from '../../internals/useTransitionStatus.svelte.js';
import type { Dispatch, SetStateAction } from '../../../shims/react.js';
import type { CollapsibleRootChangeEventDetails } from '../../../../collapsible/types.js';

export function useCollapsibleRoot(
	getParameters: () => UseCollapsibleRootParameters,
	generatedId?: string,
): UseCollapsibleRootReturnValue {
	const openState = useControlled({
		controlled: () => getParameters().open,
		default: () => getParameters().defaultOpen ?? false,
		name: 'Collapsible',
		state: 'open',
	});
	const open = $derived(openState.value);

	const transition = useTransitionStatus(() => open, true, true);

	const defaultPanelId = useBaseUiId(undefined, generatedId);
	// `undefined` uses the initial generated fallback; `null` means the panel unmounted.
	let registeredPanelId = $state<string | null | undefined>();
	const panelId = $derived(
		registeredPanelId === null ? undefined : (registeredPanelId ?? defaultPanelId),
	);

	function setPanelIdState(action: SetStateAction<string | null | undefined>) {
		registeredPanelId = typeof action === 'function' ? action(registeredPanelId) : action;
	}

	function setOpen(nextOpen: boolean) {
		openState.setValue(nextOpen);
	}

	function handleTrigger(event: MouseEvent | KeyboardEvent) {
		const nextOpen = !open;
		const eventDetails = createChangeEventDetails(REASONS.triggerPress, event);

		getParameters().onOpenChange(nextOpen, eventDetails);

		if (eventDetails.isCanceled) {
			return;
		}

		setOpen(nextOpen);
	}

	return {
		defaultPanelId,
		get disabled() {
			return getParameters().disabled;
		},
		handleTrigger,
		get mounted() {
			return transition.mounted;
		},
		get open() {
			return open;
		},
		get panelId() {
			return panelId;
		},
		setMounted: transition.setMounted,
		setOpen,
		setPanelIdState,
		get transitionStatus() {
			return transition.transitionStatus;
		},
	};
}

export interface UseCollapsibleRootParameters {
	open?: boolean | undefined;
	defaultOpen?: boolean | undefined;
	onOpenChange: (open: boolean, eventDetails: CollapsibleRootChangeEventDetails) => void;
	disabled: boolean;
}

export interface UseCollapsibleRootReturnValue {
	readonly defaultPanelId: string | undefined;
	readonly disabled: boolean;
	handleTrigger: (event: MouseEvent | KeyboardEvent) => void;
	readonly mounted: boolean;
	readonly open: boolean;
	readonly panelId: string | undefined;
	setMounted: (nextMounted: boolean) => void;
	setOpen: (open: boolean) => void;
	setPanelIdState: Dispatch<SetStateAction<string | null | undefined>>;
	readonly transitionStatus: TransitionStatus;
}
