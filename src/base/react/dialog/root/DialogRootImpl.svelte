<!--
  Svelte port of useRenderDialogRoot in packages/react/src/dialog/root/useRenderDialogRoot.tsx @ v1.9.0
  Dialog, AlertDialog and Drawer roots render this with their `mode`.
-->
<script lang="ts" generics="Payload">
	import { untrack } from 'svelte';
	import DialogInteractions from './DialogInteractions.svelte';
	import { setDialogRootContext, useDialogRootContext } from './DialogRootContext.svelte.js';
	import { DialogStore } from '../store/DialogStore.js';
	import type { DialogRootProps } from './DialogRoot.js';
	import { createChangeEventDetails } from '../../internals/createBaseUIEventDetails.js';
	import { REASONS } from '../../internals/reasons.js';
	import {
		useImplicitActiveTrigger,
		useOpenStateTransitions,
		usePopupRootStore,
		usePopupRootSync,
	} from '../../utils/popups/popupStoreUtils.svelte.js';
	import PopupHandleAttachment from '../../utils/popups/PopupHandleAttachment.svelte';
	import { useIsoLayoutEffect } from '../../../utils/useIsoLayoutEffect.svelte.js';

	type DialogRootMode = 'dialog' | 'drawer' | 'alert-dialog';

	let {
		mode,
		props,
	}: {
		mode: DialogRootMode;
		props: DialogRootProps<Payload>;
	} = $props();

	const isDrawer = $derived(mode === 'drawer');
	const isAlertDialog = $derived(mode === 'alert-dialog');
	const modal = $derived(isAlertDialog ? true : (props.modal ?? true));
	const disablePointerDismissal = $derived(
		isAlertDialog || (props.disablePointerDismissal ?? false),
	);
	const role: 'dialog' | 'alertdialog' = $derived(isAlertDialog ? 'alertdialog' : 'dialog');

	const uid = $props.id();
	const parentStore = useDialogRootContext(true);
	const nested = parentStore != null;
	const rootState = () => ({ modal, disablePointerDismissal, nested, role });

	// The store is owned by this Root instance and created exactly once. It is not tied to the handle:
	// the handle attaches to it, so swapping the handle re-attaches rather than recreating state.
	// Default values are only initial values; controlled values and root state are synced after creation.
	// Dialogs pass the popup element to Floating UI as the floating element (`treatPopupAsFloatingElement`).
	const store = untrack(() =>
		usePopupRootStore(
			(floatingId, floatingNested) =>
				new DialogStore<Payload>(
					{
						open: props.defaultOpen ?? false,
						openProp: props.open,
						activeTriggerId: props.defaultTriggerId ?? null,
						triggerIdProp: props.triggerId,
						...rootState(),
					},
					floatingId,
					floatingNested,
				),
			true,
			uid,
		),
	);

	store.useControlledProp('openProp', () => props.open);
	store.useControlledProp('triggerIdProp', () => props.triggerId);

	store.useSyncedValues(rootState);
	store.useContextCallback('onOpenChange', () => props.onOpenChange);
	store.useContextCallback('onOpenChangeComplete', () => props.onOpenChangeComplete);

	const open = $derived(store.useState('open'));
	const mounted = $derived(store.useState('mounted'));
	const payload = $derived(store.useState('payload') as Payload | undefined);

	usePopupRootSync(store, () => open);
	useImplicitActiveTrigger(store);
	const { forceUnmount } = useOpenStateTransitions(() => store.useState('open'), store);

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

	setDialogRootContext(store as DialogStore<unknown>);

	// Detached triggers share this one Root, so mounting its interactions eagerly is cheap. The
	// trigger props they publish then stay stable, so opening and closing doesn't re-render inactive
	// triggers.
	const shouldRenderInteractions = $derived(open || mounted || props.handle != null);
</script>

{#if props.handle}
	<PopupHandleAttachment handle={props.handle} {store} />
{/if}
{#if shouldRenderInteractions}
	<DialogInteractions {store} parentContext={parentStore?.context} {isDrawer} />
{/if}
{@render props.children?.({ payload })}
