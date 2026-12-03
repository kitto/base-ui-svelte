<!--
	Ported from mui/base-ui packages/react/src/tooltip/root/TooltipRoot.tsx @ v1.9.0
	Props arrive as one object so controlled props stay reactive.
-->
<script lang="ts" generics="Payload = unknown">
	import { untrack } from 'svelte';
	import { useIsoLayoutEffect } from '../base/utils/useIsoLayoutEffect.svelte.js';
	import { setTooltipRootContext } from '../base/react/tooltip/root/TooltipRootContext.svelte.js';
	import type { TooltipRootContext } from '../base/react/tooltip/root/TooltipRootContext.svelte.js';
	import TooltipInteractions from '../base/react/tooltip/root/TooltipInteractions.svelte';
	import { TooltipStore } from '../base/react/tooltip/store/TooltipStore.js';
	import type { State as TooltipStoreState } from '../base/react/tooltip/store/TooltipStore.js';
	import { createChangeEventDetails } from '../base/react/internals/createBaseUIEventDetails.js';
	import { REASONS } from '../base/react/internals/reasons.js';
	import {
		useImplicitActiveTrigger,
		useOpenStateTransitions,
		usePopupRootStore,
	} from '../base/react/utils/popups/popupStoreUtils.svelte.js';
	import PopupHandleAttachment from '../base/react/utils/popups/PopupHandleAttachment.svelte';
	import type { TooltipRootProps } from './types.js';

	let props: TooltipRootProps<Payload> = $props();

	const disabled = $derived(props.disabled ?? false);
	const disableHoverablePopup = $derived(props.disableHoverablePopup ?? false);
	const trackCursorAxis = $derived(props.trackCursorAxis ?? 'none');

	const uid = $props.id();

	const store = untrack(() =>
		usePopupRootStore(
			(floatingId, nested) =>
				new TooltipStore<Payload>(
					{
						open: props.defaultOpen ?? false,
						openProp: props.open,
						activeTriggerId: props.defaultTriggerId ?? null,
						triggerIdProp: props.triggerId,
					},
					floatingId,
					nested,
				),
			false,
			uid,
		),
	);

	store.useControlledProp('openProp', () => props.open);
	store.useControlledProp('triggerIdProp', () => props.triggerId);

	store.useContextCallback('onOpenChange', () => props.onOpenChange);
	store.useContextCallback('onOpenChangeComplete', () => props.onOpenChangeComplete);

	const openState = $derived(store.useState('open'));
	const open = $derived(!disabled && openState);

	const activeTriggerId = $derived(store.useState('activeTriggerId'));
	const mounted = $derived(store.useState('mounted'));
	const payload = $derived(store.useState('payload') as Payload | undefined);

	store.useSyncedValues(() => ({
		trackCursorAxis,
		disableHoverablePopup,
		disabled,
	}));

	useImplicitActiveTrigger(store, () => ({ closeOnActiveTriggerUnmount: true }));
	const transitions = useOpenStateTransitions(() => open, store);
	const { forceUnmount } = transitions;
	const transitionStatus = $derived(transitions.transitionStatus);
	const isInstantPhase = $derived(store.useState('isInstantPhase'));
	const instantType = $derived(store.useState('instantType'));
	const lastOpenChangeReason = $derived(store.useState('lastOpenChangeReason'));

	// Animations should be instant in two cases:
	// 1) Opening during the provider's instant phase (adjacent tooltip opens instantly)
	// 2) Closing because another tooltip opened (reason === 'none')
	// Otherwise, allow the animation to play. In particular, do not disable animations
	// during the 'ending' phase unless it's due to a sibling opening.
	let previousInstantType: TooltipStoreState<Payload>['instantType'] | null = null;

	useIsoLayoutEffect(
		() => {
			if (openState && disabled) {
				store.setOpen(false, createChangeEventDetails(REASONS.disabled));
			}
		},
		() => [openState, disabled],
	);

	useIsoLayoutEffect(
		() => {
			if (
				(transitionStatus === 'ending' && lastOpenChangeReason === REASONS.none) ||
				(transitionStatus !== 'ending' && isInstantPhase)
			) {
				// Capture the current instant type so we can restore it later
				// and set to 'delay' to disable animations while moving from one trigger to another
				// within a delay group.
				if (instantType !== 'delay') {
					previousInstantType = instantType;
				}
				store.set('instantType', 'delay');
			} else if (previousInstantType !== null) {
				store.set('instantType', previousInstantType);
				previousInstantType = null;
			}
		},
		() => [transitionStatus, isInstantPhase, lastOpenChangeReason, instantType],
	);

	useIsoLayoutEffect(
		() => {
			if (open) {
				if (activeTriggerId == null) {
					store.set('payload', undefined);
				}
			}
		},
		() => [activeTriggerId, open],
	);

	// `useImperativeHandle(actionsRef, …)`
	useIsoLayoutEffect(
		() => {
			const actionsRef = props.actionsRef;
			if (!actionsRef) {
				return undefined;
			}
			actionsRef.current = {
				unmount: forceUnmount,
				close: () => store.setOpen(false, createChangeEventDetails(REASONS.imperativeAction)),
			};
			// Svelte: a keyed replacement can mount before an outgoing Root with an outro is destroyed,
			// so clear the ref only while it still holds this Root's actions.
			const actions = actionsRef.current;
			return () => {
				if (actionsRef.current === actions) {
					actionsRef.current = null;
				}
			};
		},
		() => [props.actionsRef],
	);

	setTooltipRootContext(store as TooltipRootContext);

	const shouldRenderInteractions = $derived(
		open || mounted || (!disabled && trackCursorAxis !== 'none'),
	);
</script>

{#if props.handle}
	<PopupHandleAttachment handle={props.handle} {store} />
{/if}
{#if shouldRenderInteractions}
	<TooltipInteractions {store} {disabled} {trackCursorAxis} />
{/if}
{@render props.children?.({ payload })}
