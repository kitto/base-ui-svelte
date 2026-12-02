<!-- Ported from mui/base-ui packages/react/src/toast/viewport/ToastViewport.tsx @ v1.9.0 -->
<script lang="ts">
	import { untrack } from 'svelte';
	import { addEventListener } from '../base/utils/addEventListener.js';
	import { mergeCleanups } from '../base/utils/mergeCleanups.js';
	import { ownerDocument, ownerWindow } from '../base/utils/owner.js';
	import { visuallyHidden } from '../base/utils/visuallyHidden.js';
	import { useTimeout } from '../base/utils/useTimeout.js';
	import {
		activeElement,
		contains,
		getTarget,
	} from '../base/react/floating-ui-react/utils/element.js';
	import FocusGuard from '../base/react/utils/FocusGuard.svelte';
	import { useToastProviderContext } from '../base/react/toast/provider/ToastProviderContext.svelte.js';
	import { isFocusVisible } from '../base/react/toast/utils/focusVisible.js';
	import * as ToastViewportCssVars from '../base/react/toast/viewport/ToastViewportCssVars.js';
	import ToastNodeContent from '../base/react/toast/utils/ToastNodeContent.svelte';
	import { mergeProps, styleToString } from '../internal/merge-props.js';
	import RenderElement from '../internal/render-element.svelte';
	import type { ToastViewportProps, ToastViewportState } from './types.js';

	let {
		render,
		class: className,
		style,
		ref = $bindable(null),
		children,
		...elementProps
	}: ToastViewportProps = $props();

	const store = useToastProviderContext();
	const windowFocusTimeout = useTimeout();

	let handlingFocusGuard = false;
	let markedReadyForMouseLeave = false;
	let touchActive = false;

	const isEmpty = $derived(store.useState('isEmpty'));
	const toasts = $derived(store.useState('toasts'));
	const focused = $derived(store.useState('focused'));
	const expanded = $derived(store.useState('expanded'));
	const prevFocusElement = $derived(store.useState('prevFocusElement'));
	const frontmostHeight = $derived(toasts[0]?.height);

	const hasTransitioningToasts = $derived(
		toasts.some((toast) => toast.transitionStatus === 'ending'),
	);
	const highPriorityToasts = $derived(toasts.filter((toast) => toast.priority === 'high'));

	$effect(() => {
		// `store.state.viewport` isn't available on the first render, since the portal node hasn't
		// yet been created. Depending on `isEmpty` ensures the listeners are attached once toasts
		// exist and the viewport ref is available.
		if (isEmpty) {
			return undefined;
		}
		return untrack(() => {
			const viewport = store.getSnapshot().viewport;
			if (!viewport) {
				return undefined;
			}

			const win = ownerWindow(viewport);
			const doc = ownerDocument(viewport);

			// Listen globally for F6 so we can force-focus the viewport.
			function handleGlobalKeyDown(event: KeyboardEvent) {
				if (event.key === 'F6' && getTarget(event) !== viewport) {
					event.preventDefault();
					store.set('prevFocusElement', activeElement(doc) as HTMLElement | null);
					viewport?.focus({ preventScroll: true });
					store.pauseTimers();
					store.set('focused', true);
				}
			}

			function handleWindowBlur(event: FocusEvent) {
				if (getTarget(event) !== win) {
					return;
				}

				store.set('isWindowFocused', false);
				store.pauseTimers();
			}

			function handleWindowFocus(event: FocusEvent) {
				if (event.relatedTarget) {
					return;
				}

				const target = getTarget(event);
				const activeEl = activeElement(ownerDocument(viewport));
				if (
					target === win ||
					!contains(viewport, target as HTMLElement | null) ||
					!isFocusVisible(activeEl)
				) {
					store.resumeTimers();
				}

				// Wait for the `handleFocus` event to fire.
				windowFocusTimeout.start(0, () => store.set('isWindowFocused', true));
			}

			return mergeCleanups(
				addEventListener(win, 'keydown', handleGlobalKeyDown),
				addEventListener(win, 'blur', handleWindowBlur, true),
				addEventListener(win, 'focus', handleWindowFocus, true),
				addEventListener(doc, 'pointerdown', store.handleDocumentPointerDown, true),
			);
		});
	});

	function handleFocusGuard(event: FocusEvent) {
		handlingFocusGuard = true;

		// If we're coming off the container, move to the first toast that can hold
		// focus, skipping toasts that are animating out or inert because they're limited.
		const currentToasts = store.getSnapshot().toasts;
		const firstFocusableToast =
			event.relatedTarget === store.getSnapshot().viewport
				? currentToasts.find((toast) => toast.transitionStatus !== 'ending' && !toast.limited)
				: undefined;

		if (firstFocusableToast) {
			firstFocusableToast.ref?.current?.focus();
		} else {
			store.restoreFocusToPrevElement();
		}
	}

	function handleKeyDown(event: KeyboardEvent) {
		if (
			event.key === 'Tab' &&
			event.shiftKey &&
			getTarget(event) === store.getSnapshot().viewport
		) {
			event.preventDefault();
			// Restoring focus blurs the viewport, and `handleBlur` resumes the timers
			// from there. Resuming here as well would also fire when the previously
			// focused element lives inside the viewport, letting toasts dismiss out
			// from under the keyboard.
			store.restoreFocusToPrevElement();
		}
	}

	function flushMouseLeave() {
		const hasEndingToasts = store
			.getSnapshot()
			.toasts.some((toast) => toast.transitionStatus === 'ending');

		if (hasEndingToasts || touchActive || !markedReadyForMouseLeave) {
			return;
		}

		// Apply any mouseleave that was deferred until transitions finished.
		store.set('hovering', false);
		if (!store.select('expandedOrOutOfFocus')) {
			store.resumeTimers();
		}
		markedReadyForMouseLeave = false;
	}

	$effect(() => {
		void hasTransitioningToasts;
		untrack(flushMouseLeave);
	});

	function handleMouseEnter() {
		store.pauseTimers();
		store.set('hovering', true);
		markedReadyForMouseLeave = false;
	}

	function handleMouseLeave() {
		// Defer to `flushMouseLeave`: while toasts are transitioning out or a touch gesture is
		// active it records the intent and collapses later; otherwise it collapses immediately.
		markedReadyForMouseLeave = true;
		flushMouseLeave();
	}

	// Svelte: React's `onMouseEnter`/`onMouseLeave` are built from `mouseover`/`mouseout`, firing
	// when the pointer crosses the viewport's boundary. Native `mouseenter` on a toast never reaches
	// the viewport, so the same events and boundary check are used here.
	function handleMouseOver(event: MouseEvent) {
		if (contains(event.currentTarget as Element, event.relatedTarget as Element | null)) {
			return;
		}
		handleMouseEnter();
	}

	function handleMouseOut(event: MouseEvent) {
		if (contains(event.currentTarget as Element, event.relatedTarget as Element | null)) {
			return;
		}
		handleMouseLeave();
	}

	function handlePointerDown(event: PointerEvent) {
		if (event.pointerType === 'touch') {
			touchActive = true;
		}
	}

	function handlePointerEnd(event: PointerEvent) {
		if (event.pointerType !== 'touch') {
			return;
		}

		touchActive = false;
		flushMouseLeave();
	}

	function handleFocus() {
		if (handlingFocusGuard) {
			handlingFocusGuard = false;
			return;
		}

		if (store.getSnapshot().focused) {
			return;
		}

		// Only set focused when the active element is focus-visible.
		// This prevents the viewport from staying expanded when clicking inside without
		// keyboard navigation.
		if (isFocusVisible(activeElement(ownerDocument(store.getSnapshot().viewport)))) {
			store.set('focused', true);
			store.pauseTimers();
		}
	}

	function handleBlur(event: FocusEvent) {
		if (
			!store.getSnapshot().focused ||
			contains(store.getSnapshot().viewport, event.relatedTarget as HTMLElement | null)
		) {
			return;
		}

		store.set('focused', false);
		if (!store.select('expandedOrOutOfFocus')) {
			store.resumeTimers();
		}
	}

	const defaultProps = $derived({
		tabindex: -1,
		role: 'region',
		'aria-live': 'polite',
		'aria-atomic': false,
		'aria-relevant': 'additions text',
		'aria-label': 'Notifications',
		onmouseover: handleMouseOver,
		onmousemove: handleMouseEnter,
		onmouseout: handleMouseOut,
		onfocusin: handleFocus,
		onfocusout: handleBlur,
		onkeydown: handleKeyDown,
		onclick: handleFocus,
		onpointerdown: handlePointerDown,
		onpointerup: handlePointerEnd,
		onpointercancel: handlePointerEnd,
		style: {
			[ToastViewportCssVars.frontmostHeight]: frontmostHeight ? `${frontmostHeight}px` : undefined,
		},
	});

	const partState: ToastViewportState = $derived({
		expanded,
	});

	const showFocusGuard = $derived(!isEmpty && Boolean(prevFocusElement));
</script>

{#snippet content()}
	{#if showFocusGuard}<FocusGuard onfocus={handleFocusGuard} />{/if}
	{@render children?.()}
	{#if showFocusGuard}<FocusGuard onfocus={handleFocusGuard} />{/if}
{/snippet}

{#if showFocusGuard}<FocusGuard onfocus={handleFocusGuard} />{/if}
<RenderElement
	tag="div"
	{render}
	class={className}
	{style}
	state={partState}
	bind:ref
	refs={[store.setViewport]}
	props={mergeProps(defaultProps, elementProps)}
	children={content}
/>
{#if !focused && highPriorityToasts.length > 0}
	<div style={styleToString(visuallyHidden)}>
		{#each highPriorityToasts as toast (toast.id)}
			<div role="alert" aria-atomic="true">
				<div><ToastNodeContent node={toast.title} /></div>
				<div><ToastNodeContent node={toast.description} /></div>
			</div>
		{/each}
	</div>
{/if}
