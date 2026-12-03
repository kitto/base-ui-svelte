<!--
	Svelte port of PopoverRootComponent in packages/react/src/popover/root/PopoverRoot.tsx @ v1.9.0.
	Props arrive as one object so controlled props stay reactive.
-->
<script lang="ts" generics="Payload = unknown">
	import { untrack } from 'svelte';
	import { useIsoLayoutEffect } from '../../../utils/useIsoLayoutEffect.svelte.js';
	import { setPopoverRootContext } from './PopoverRootContext.svelte.js';
	import type { PopoverRootContext } from './PopoverRootContext.svelte.js';
	import PopoverInteractions from './PopoverInteractions.svelte';
	import { PopoverStore } from '../store/PopoverStore.js';
	import { createChangeEventDetails } from '../../internals/createBaseUIEventDetails.js';
	import { REASONS } from '../../internals/reasons.js';
	import {
		useImplicitActiveTrigger,
		useOpenStateTransitions,
		usePopupRootStore,
		usePopupRootSync,
	} from '../../utils/popups/popupStoreUtils.svelte.js';
	import PopupHandleAttachment from '../../utils/popups/PopupHandleAttachment.svelte';
	import type { PopoverRootProps } from '../../../../popover/types.js';

	let { props }: { props: PopoverRootProps<Payload> } = $props();

	const modal = $derived(props.modal ?? false);

	const uid = $props.id();

	// The store is owned by this Root instance and created exactly once. It is not tied to the
	// handle: the handle attaches to it, so swapping the handle re-attaches rather than recreating
	// state. Default values are only initial values; controlled values and root state are synced
	// after creation.
	const store = untrack(() =>
		usePopupRootStore(
			(floatingId, nested) =>
				new PopoverStore<Payload>(
					{
						modal: props.modal ?? false,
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

	// Popover-specific: dispose the patient-click timeout held in the store's context on unmount.
	useIsoLayoutEffect(
		() => store.context.stickIfOpenTimeout.disposeEffect(),
		() => [],
	);

	store.useControlledProp('openProp', () => props.open);
	store.useControlledProp('triggerIdProp', () => props.triggerId);

	const open = $derived(store.useState('open'));
	const mounted = $derived(store.useState('mounted'));
	const payload = $derived(store.useState('payload') as Payload | undefined);

	store.useContextCallback('onOpenChange', () => props.onOpenChange);
	store.useContextCallback('onOpenChangeComplete', () => props.onOpenChangeComplete);

	usePopupRootSync(store, () => open);
	useImplicitActiveTrigger(store);
	const { forceUnmount } = useOpenStateTransitions(
		() => open,
		store,
		() => {
			store.context.stickIfOpen = true;
			store.set('openChangeReason', null);
		},
	);

	store.useSyncedValues(() => ({
		modal,
	}));

	$effect(() => {
		if (!open) {
			untrack(() => store.context.stickIfOpenTimeout.clear());
		}
	});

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

	setPopoverRootContext(store as PopoverRootContext);

	// Detached triggers share this one Root, so mounting its interactions eagerly is cheap. The
	// trigger props they publish then stay stable, so opening and closing doesn't re-render
	// inactive triggers.
	const shouldRenderInteractions = $derived(open || mounted || props.handle != null);
</script>

{#if props.handle}
	<PopupHandleAttachment handle={props.handle} {store} />
{/if}
{#if shouldRenderInteractions}
	<PopoverInteractions {store} {modal} />
{/if}
{@render props.children?.({ payload })}
