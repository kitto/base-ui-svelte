<!--
	Svelte port of `MenuFilterSubmenuNavigation` in
	packages/react/src/menu/filter-submenu-root/MenuFilterSubmenuRoot.tsx @ v1.9.0
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { isHTMLElement } from '@floating-ui/utils/dom';
	import { ownerDocument } from '../../../utils/owner.js';
	import { activeElement, contains } from '../../../utils/shadowDom.js';
	import { useIsoLayoutEffect } from '../../../utils/useIsoLayoutEffect.svelte.js';
	import { useMenuRootContext } from '../root/MenuRootContext.svelte.js';
	import type { MenuRoot } from '../root/MenuRoot.js';
	import type { MenuStore } from '../store/MenuStore.js';
	import { setMenuSubmenuRootContext } from '../submenu-root/MenuSubmenuRootContext.svelte.js';
	import { useDirection } from '../../internals/direction-context/DirectionContext.svelte.js';
	import {
		isCrossOrientationCloseKey,
		isCrossOrientationOpenKey,
		isMainOrientationKey,
	} from '../../floating-ui-react/hooks/useListNavigation.svelte.js';
	import { stopEvent } from '../../floating-ui-react/utils/event.js';
	import { createChangeEventDetails } from '../../internals/createBaseUIEventDetails.js';
	import { REASONS } from '../../internals/reasons.js';
	import type { BaseUIEvent } from '../../types/index.js';
	import { moveHighlightFrom } from '../filter-root/moveHighlightFrom.js';

	interface Props {
		children?: Snippet | undefined;
		parentStore: MenuStore<unknown>;
		parentVirtualFocus: boolean;
		parentAllowEscape: boolean;
		parentOrientation: MenuRoot.Orientation;
		parentLoopFocus: boolean;
		onSubmenuEnter(trigger: HTMLElement, event: KeyboardEvent): void;
		onSubmenuExit(event: KeyboardEvent): void;
		getReturnElement(): HTMLElement | null;
	}

	let {
		children,
		parentStore,
		parentVirtualFocus,
		parentAllowEscape,
		parentOrientation,
		parentLoopFocus,
		onSubmenuEnter,
		onSubmenuExit,
		getReturnElement,
	}: Props = $props();

	const rootContext = useMenuRootContext();
	const { store } = rootContext;
	const direction = useDirection();

	const mounted = $derived(store.useState('mounted'));

	let wasMounted = false;

	function handleReturnFocus() {
		// A plain parent has no input to return to. Focus the trigger this submenu opened from, as a
		// plain submenu does, so a hover close doesn't strand focus on the body.
		const [ownTrigger] = store.context.triggerElements.elements();
		return getReturnElement() ?? (isHTMLElement(ownTrigger) ? ownTrigger : null);
	}

	// A hover close makes the focus manager skip its return focus, which would strand the submenu
	// input's focus on the body once the popup unmounts.
	useIsoLayoutEffect(
		() => {
			const previouslyMounted = wasMounted;
			wasMounted = mounted;
			if (mounted || !previouslyMounted) {
				return;
			}

			const returnElement = handleReturnFocus();
			if (!returnElement || !parentStore.select('open')) {
				return;
			}
			const doc = ownerDocument(returnElement);
			const activeEl = activeElement(doc);
			if (activeEl === doc.body || contains(store.select('popupElement'), activeEl)) {
				returnElement.focus({ preventScroll: true });
			}
		},
		() => [mounted],
	);

	function moveInParent(from: HTMLElement, event: KeyboardEvent) {
		const item = moveHighlightFrom(parentStore, from, event, {
			orientation: parentOrientation,
			rtl: direction() === 'rtl',
			loopFocus: parentLoopFocus,
			allowEscape: parentAllowEscape,
		});
		if (!parentVirtualFocus) {
			item?.focus({ preventScroll: true });
		}
	}

	function close(event: KeyboardEvent) {
		if (!store.select('open')) {
			return;
		}

		// The key can reach this popup re-dispatched on its highlighted item, so it can't be left to
		// bubble to the parent. A close key that also navigates the parent moves it from here.
		stopEvent(event);
		const trigger = store.select('activeTriggerElement');

		const eventDetails = createChangeEventDetails(REASONS.listNavigation, event);
		store.setOpen(false, eventDetails);

		if (!eventDetails.isCanceled) {
			onSubmenuExit(event);
		}

		// `onSubmenuExit` bails when the submenu was opened by pointer, so return focus here.
		const returnElement = getReturnElement() ?? store.select('activeTriggerElement');
		if (
			!store.select('open') &&
			isHTMLElement(returnElement) &&
			activeElement(ownerDocument(returnElement)) !== returnElement
		) {
			returnElement.focus();
		}

		if (
			!store.select('open') &&
			isHTMLElement(trigger) &&
			isMainOrientationKey(event.key, parentOrientation)
		) {
			moveInParent(trigger, event);
		}
	}

	function handleTriggerKeyDown(event: BaseUIEvent<KeyboardEvent>) {
		const currentTarget = event.currentTarget as HTMLElement;
		if (isMainOrientationKey(event.key, parentOrientation)) {
			moveInParent(currentTarget, event);
			event.preventBaseUIHandler();
			stopEvent(event);
			return;
		}

		const open = store.select('open');
		const isRtl = direction() === 'rtl';
		const isCloseKey = isCrossOrientationCloseKey(event.key, rootContext.orientation, isRtl, false);

		if (open && isCloseKey) {
			close(event);
			return;
		}

		const isOpenKey = isCrossOrientationOpenKey(event.key, parentOrientation, isRtl);
		if (!isOpenKey) {
			return;
		}

		stopEvent(event);

		if (open) {
			// Re-entering an already-open submenu hands the cursor to its own focus owner. The
			// highlight is kept, so an automatic highlight or an earlier keyboard position survives.
			onSubmenuEnter(currentTarget, event);
			store.context.virtualFocusRef?.current?.focus({ preventScroll: true });
			return;
		}

		store.setOpen(true, createChangeEventDetails(REASONS.listNavigation, event, currentTarget));
	}

	function handlePopupKeyDown(event: KeyboardEvent) {
		// A key that composes text in the input must not close the submenu.
		if (event.which === 229) {
			return;
		}
		const isCloseKey = isCrossOrientationCloseKey(
			event.key,
			rootContext.orientation,
			direction() === 'rtl',
			false,
		);
		if (isCloseKey) {
			close(event);
		}
	}

	setMenuSubmenuRootContext({
		getReturnElement: handleReturnFocus,
		onTriggerKeyDown: handleTriggerKeyDown,
		onPopupKeyDown: handlePopupKeyDown,
	});
</script>

{@render children?.()}
