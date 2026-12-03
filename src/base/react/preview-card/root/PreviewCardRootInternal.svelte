<!--
	Svelte port of PreviewCardRootComponent in packages/react/src/preview-card/root/PreviewCardRoot.tsx @ v1.9.0.
	Props arrive as one object so controlled props stay reactive.
-->
<script lang="ts" generics="Payload = unknown">
	import { untrack } from 'svelte';
	import { useIsoLayoutEffect } from '../../../utils/useIsoLayoutEffect.svelte.js';
	import { setPreviewCardRootContext } from './PreviewCardContext.svelte.js';
	import type { PreviewCardRootContext } from './PreviewCardContext.svelte.js';
	import PreviewCardInteractions from './PreviewCardInteractions.svelte';
	import { PreviewCardStore } from '../store/PreviewCardStore.js';
	import { createChangeEventDetails } from '../../internals/createBaseUIEventDetails.js';
	import { REASONS } from '../../internals/reasons.js';
	import {
		useImplicitActiveTrigger,
		useOpenStateTransitions,
		usePopupRootStore,
	} from '../../utils/popups/popupStoreUtils.svelte.js';
	import PopupHandleAttachment from '../../utils/popups/PopupHandleAttachment.svelte';
	import type { PreviewCardRootProps } from '../../../../preview-card/types.js';

	let { props }: { props: PreviewCardRootProps<Payload> } = $props();

	const uid = $props.id();

	const store = untrack(() =>
		usePopupRootStore(
			(floatingId, nested) =>
				new PreviewCardStore<Payload>(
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

	const open = $derived(store.useState('open'));
	const activeTriggerId = $derived(store.useState('activeTriggerId'));
	const mounted = $derived(store.useState('mounted'));
	const payload = $derived(store.useState('payload') as Payload | undefined);

	useImplicitActiveTrigger(store, () => ({ closeOnActiveTriggerUnmount: true }));
	const { forceUnmount } = useOpenStateTransitions(
		() => open,
		store,
		() => {
			store.context.inlineRectCoordsRef.current = undefined;
		},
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

	setPreviewCardRootContext(store as PreviewCardRootContext);

	// Detached triggers share this one Root, so mounting its interactions eagerly is cheap. The
	// trigger props they publish then stay stable, so opening and closing doesn't re-render inactive
	// triggers.
	const shouldRenderInteractions = $derived(open || mounted || props.handle != null);
</script>

{#if props.handle}
	<PopupHandleAttachment handle={props.handle} {store} />
{/if}
{#if shouldRenderInteractions}
	<PreviewCardInteractions {store} />
{/if}
{@render props.children?.({ payload })}
