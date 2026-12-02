<!-- Svelte port of DialogInteractions in packages/react/src/dialog/root/useDialogRoot.ts @ v1.9.0 -->
<script lang="ts">
	import { useIsoLayoutEffect } from '../../../utils/useIsoLayoutEffect.svelte.js';
	import { useScrollLock } from '../../../utils/useScrollLock.svelte.js';
	import { useValueAsRef } from '../../../utils/useValueAsRef.svelte.js';
	import { useDismiss } from '../../floating-ui-react/hooks/useDismiss.svelte.js';
	import { contains, getTarget } from '../../floating-ui-react/utils/element.js';
	import type { DialogStore } from '../store/DialogStore.js';
	import { usePopupInteractionProps } from '../../utils/popups/popupStoreUtils.svelte.js';

	let {
		store,
		parentContext,
		isDrawer,
	}: {
		store: DialogStore<any>;
		parentContext: DialogStore<unknown>['context'] | undefined;
		isDrawer: boolean;
	} = $props();

	const open = $derived(store.useState('open'));
	const mounted = $derived(store.useState('mounted'));
	const disablePointerDismissal = $derived(store.useState('disablePointerDismissal'));
	const modal = $derived(store.useState('modal'));
	const popupElement = $derived(store.useState('popupElement'));
	// Base UI's dismiss callbacks close over these render values. Mirrors keep the latest ones
	// readable when a callback runs during or after unmount.
	const modalRef = useValueAsRef(() => modal);
	const popupElementRef = useValueAsRef(() => popupElement);
	const disablePointerDismissalRef = useValueAsRef(() => disablePointerDismissal);
	// svelte-ignore state_referenced_locally
	const floatingRootContext = store.useState('floatingRootContext');

	let ownNestedOpenDialogs = $state(0);
	let ownNestedOpenDrawers = $state(0);
	const isTopmost = $derived(ownNestedOpenDialogs === 0);
	const isTopmostRef = useValueAsRef(() => isTopmost);

	const dismiss = useDismiss(floatingRootContext, () => ({
		outsidePressEvent() {
			if (store.context.internalBackdropRef.current || store.context.backdropRef.current) {
				return 'intentional';
			}
			// Ensure `aria-hidden` on outside elements is removed immediately
			// on outside press when trapping focus.
			return {
				mouse: modalRef.current === 'trap-focus' ? 'sloppy' : 'intentional',
				touch: 'sloppy',
			};
		},
		outsidePress(event) {
			if (!store.context.outsidePressEnabledRef.current) {
				return false;
			}

			// For mouse events, only accept left button (button 0)
			// For touch events, a single touch is equivalent to left button
			if ('button' in event && event.button !== 0) {
				return false;
			}
			if ('touches' in event) {
				// Outside press can be handled on `touchend`, where the lifted point is
				// reported in `changedTouches` and `touches` contains any remaining
				// active points. Treat it as a single-finger tap only when exactly one
				// touch ended and no other fingers are still down.
				if (event.type === 'touchend') {
					if (event.changedTouches.length !== 1 || event.touches.length !== 0) {
						return false;
					}
				} else if (event.touches.length !== 1) {
					return false;
				}
			}

			const target = getTarget(event) as Element | null;
			if (isTopmostRef.current && !disablePointerDismissalRef.current) {
				// Only close if the click occurred on the dialog's owning backdrop.
				// This supports multiple modal dialogs that aren't nested in the component tree:
				// https://github.com/mui/base-ui/issues/1320
				if (modalRef.current) {
					const internalBackdrop = store.context.internalBackdropRef.current;
					const backdrop = store.context.backdropRef.current;
					return internalBackdrop || backdrop
						? internalBackdrop === target ||
								backdrop === target ||
								(contains(target, popupElementRef.current) &&
									!target?.hasAttribute('data-base-ui-portal'))
						: true;
				}
				return true;
			}
			return false;
		},
		escapeKey: isTopmost,
	}));

	useScrollLock(
		() => open && modal === true,
		() => popupElement,
	);

	// Listen for nested open/close events on this store to maintain the counts.
	// A close notification is an open notification with zeroed counts.
	// svelte-ignore state_referenced_locally
	store.useContextCallback(
		'onNestedDialogOpen',
		() => (dialogCount: number, drawerCount: number) => {
			// A handle-backed root keeps these interactions mounted while closed. Ignore nested roots that
			// open meanwhile so their counts don't carry into the next open session.
			if (!store.select('open') && !store.select('mounted')) {
				return;
			}
			ownNestedOpenDialogs = dialogCount;
			ownNestedOpenDrawers = drawerCount;
		},
	);

	useIsoLayoutEffect(
		() => {
			if (!open && !mounted) {
				ownNestedOpenDialogs = 0;
				ownNestedOpenDrawers = 0;
			}
		},
		() => [open, mounted],
	);

	// Notify parent of our open/close state using parent callbacks, if any
	useIsoLayoutEffect(
		() => {
			const wasOpen = open;
			if (parentContext?.onNestedDialogOpen) {
				if (wasOpen) {
					parentContext.onNestedDialogOpen(
						ownNestedOpenDialogs + 1,
						ownNestedOpenDrawers + (isDrawer ? 1 : 0),
					);
				}
			}
			return () => {
				if (parentContext?.onNestedDialogOpen && wasOpen) {
					parentContext.onNestedDialogOpen(0, 0);
				}
			};
		},
		() => [isDrawer, open, ownNestedOpenDialogs, ownNestedOpenDrawers, parentContext],
	);

	// svelte-ignore state_referenced_locally
	usePopupInteractionProps(store, () => ({
		// `enabled` is not passed to `useDismiss`, so its props are always defined,
		// and `trigger` is the same object as `reference`.
		activeTriggerProps: dismiss.reference!,
		inactiveTriggerProps: dismiss.trigger!,
		// DialogPopup and DrawerPopup spread `FOCUSABLE_POPUP_PROPS` directly, so
		// this only needs to carry the dismiss handlers.
		popupProps: dismiss.floating!,
		nestedOpenDialogCount: ownNestedOpenDialogs,
		nestedOpenDrawerCount: ownNestedOpenDrawers,
	}));
</script>
