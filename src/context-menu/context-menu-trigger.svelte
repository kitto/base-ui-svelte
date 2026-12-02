<!-- Ported from mui/base-ui packages/react/src/context-menu/trigger/ContextMenuTrigger.tsx @ v1.9.0 -->
<script lang="ts">
	import { addEventListener } from '../base/utils/addEventListener.js';
	import { ownerDocument } from '../base/utils/owner.js';
	import { useTimeout } from '../base/utils/useTimeout.js';
	import { contains, getTarget } from '../base/react/floating-ui-react/utils/element.js';
	import { stopEvent } from '../base/react/floating-ui-react/utils/event.js';
	import { useContextMenuRootContext } from '../base/react/context-menu/root/ContextMenuRootContext.svelte.js';
	import { useMenuRootContext } from '../base/react/menu/root/MenuRootContext.svelte.js';
	import { createChangeEventDetails } from '../base/react/internals/createBaseUIEventDetails.js';
	import { pressableTriggerOpenStateMapping } from '../base/react/utils/popupStateMapping.js';
	import { REASONS } from '../base/react/internals/reasons.js';
	import { findRootOwnerId } from '../base/react/menu/utils/findRootOwnerId.js';
	import { mergeProps } from '../internal/merge-props.js';
	import RenderElement from '../internal/render-element.svelte';
	import type { ContextMenuTriggerProps, ContextMenuTriggerState } from './types.js';

	const LONG_PRESS_DELAY = 500;

	/**
	 * An area that opens the menu on right click or long press.
	 * Renders a `<div>` element.
	 *
	 * Documentation: [Base UI Context Menu](https://base-ui.com/react/components/context-menu)
	 */
	let {
		render,
		class: className,
		style,
		ref = $bindable(null),
		children,
		...elementProps
	}: ContextMenuTriggerProps = $props();

	const {
		setAnchor,
		actionsRef,
		internalBackdropRef,
		backdropRef,
		positionerRef,
		allowMouseUpTriggerRef,
		initialCursorPointRef,
		rootId,
	} = useContextMenuRootContext(false);

	const { store } = useMenuRootContext(false);
	const open = $derived(store.useState('open'));
	const disabled = $derived(store.useState('disabled'));

	const triggerRef: { current: HTMLDivElement | null } = { current: null };
	let touchPosition: { x: number; y: number } | null = null;
	const longPressTimeout = useTimeout();
	const allowMouseUpTimeout = useTimeout();
	let allowMouseUp = false;
	let mouseUpAbortController: AbortController | null = null;

	function handleLongPress(x: number, y: number, event: MouseEvent | TouchEvent) {
		const isTouchEvent = event.type.startsWith('touch');

		initialCursorPointRef.current = { x, y };

		setAnchor({
			getBoundingClientRect() {
				return DOMRect.fromRect({
					width: isTouchEvent ? 10 : 0,
					height: isTouchEvent ? 10 : 0,
					x,
					y,
				});
			},
		});

		allowMouseUp = false;
		actionsRef.current?.setOpen(true, createChangeEventDetails(REASONS.triggerPress, event));

		allowMouseUpTimeout.start(LONG_PRESS_DELAY, () => {
			allowMouseUp = true;
		});
	}

	function handleContextMenu(event: MouseEvent) {
		if (disabled) {
			return;
		}
		allowMouseUpTriggerRef.current = true;
		stopEvent(event);
		handleLongPress(event.clientX, event.clientY, event);
		const doc = ownerDocument(triggerRef.current);

		// Abort a listener from a previous trigger that never saw its mouseup, and scope this
		// one to a fresh controller so it's removed on unmount if the mouseup never arrives.
		mouseUpAbortController?.abort();
		const controller = new AbortController();
		mouseUpAbortController = controller;
		doc.addEventListener(
			'mouseup',
			(mouseEvent) => {
				allowMouseUpTriggerRef.current = false;

				if (!allowMouseUp) {
					return;
				}

				allowMouseUpTimeout.clear();
				allowMouseUp = false;

				const mouseUpTarget = getTarget(mouseEvent) as Element | null;

				if (contains(positionerRef.current, mouseUpTarget)) {
					return;
				}

				if (rootId && mouseUpTarget && findRootOwnerId(mouseUpTarget) === rootId) {
					return;
				}

				actionsRef.current?.setOpen(
					false,
					createChangeEventDetails(REASONS.cancelOpen, mouseEvent),
				);
			},
			{ once: true, signal: controller.signal },
		);
	}

	function cancelLongPress() {
		longPressTimeout.clear();
		touchPosition = null;
	}

	function handleTouchStart(event: TouchEvent) {
		if (disabled) {
			cancelLongPress();
			return;
		}
		allowMouseUpTriggerRef.current = false;
		if (event.touches.length !== 1) {
			cancelLongPress();
			return;
		}

		event.stopPropagation();
		const touch = event.touches[0];
		const position = { x: touch.clientX, y: touch.clientY };
		touchPosition = position;
		longPressTimeout.start(LONG_PRESS_DELAY, () => {
			handleLongPress(position.x, position.y, event);
		});
	}

	function handleTouchMove(event: TouchEvent) {
		if (event.touches.length !== 1) {
			cancelLongPress();
			return;
		}

		if (longPressTimeout.isStarted() && touchPosition) {
			const touch = event.touches[0];
			const moveThreshold = 10;

			const deltaX = Math.abs(touch.clientX - touchPosition.x);
			const deltaY = Math.abs(touch.clientY - touchPosition.y);

			if (deltaX > moveThreshold || deltaY > moveThreshold) {
				cancelLongPress();
			}
		}
	}

	$effect(() => () => {
		// Abort a pending mouseup listener if the trigger unmounts before it fires.
		mouseUpAbortController?.abort();
	});

	$effect(() => {
		// Base UI's deps: `[backdropRef, disabled, internalBackdropRef]`.
		const isDisabled = disabled;

		function handleDocumentContextMenu(event: MouseEvent) {
			if (isDisabled) {
				return;
			}

			const target = getTarget(event);
			const targetElement = target as HTMLElement | null;
			if (
				contains(triggerRef.current, targetElement) ||
				contains(internalBackdropRef.current, targetElement) ||
				contains(backdropRef.current, targetElement)
			) {
				event.preventDefault();
			}
		}

		const doc = ownerDocument(triggerRef.current);
		return addEventListener(doc, 'contextmenu', handleDocumentContextMenu);
	});

	const state: ContextMenuTriggerState = $derived({
		open,
	});
</script>

<RenderElement
	tag="div"
	{render}
	class={className}
	{style}
	{state}
	bind:ref
	refs={[triggerRef]}
	stateAttributesMapping={pressableTriggerOpenStateMapping}
	props={mergeProps(
		{
			oncontextmenu: handleContextMenu,
			ontouchstart: handleTouchStart,
			ontouchmove: handleTouchMove,
			ontouchend: cancelLongPress,
			ontouchcancel: cancelLongPress,
			style: {
				WebkitTouchCallout: 'none',
			},
		},
		elementProps,
	)}
	{children}
/>
