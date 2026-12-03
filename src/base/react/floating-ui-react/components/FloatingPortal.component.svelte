<!--
  Svelte port of FloatingPortal and useFloatingPortalNode in
  packages/react/src/floating-ui-react/components/FloatingPortal.tsx @ v1.9.0

  The hooks and context are in FloatingPortal.svelte.ts.
  React portals keep the React tree; here the portal node is mounted into the container with
  `mount()` and the caller's context, so children still read their parents' context.
-->
<script lang="ts" module>
	import type { Snippet } from 'svelte';
	import type { BaseUIComponentProps } from '../../../../internal/render.js';

	export interface FloatingPortalState {}

	export interface FloatingPortalProps extends BaseUIComponentProps<FloatingPortalState> {
		/**
		 * A parent element to render the portal element into.
		 */
		container?:
			| HTMLElement
			| ShadowRoot
			| null
			| { current: HTMLElement | ShadowRoot | null }
			| undefined;
		/**
		 * @ignore
		 * The role for the hidden `aria-owns` owner element.
		 */
		portalOwnerRole?: string | undefined;
		children?: Snippet | undefined;
	}
</script>

<script lang="ts">
	import { getAllContexts, mount, unmount, untrack } from 'svelte';
	import { isNode } from '@floating-ui/utils/dom';
	import { addEventListener } from '../../../utils/addEventListener.js';
	import { mergeCleanups } from '../../../utils/mergeCleanups.js';
	import FocusGuard from '../../utils/FocusGuard.svelte';
	import {
		enableFocusInside,
		disableFocusInside,
		getPreviousTabbable,
		getNextTabbable,
		isOutsideEvent,
	} from '../utils/tabbable.js';
	import { createChangeEventDetails } from '../../internals/createBaseUIEventDetails.js';
	import { REASONS } from '../../internals/reasons.js';
	import { createAttribute } from '../utils/createAttribute.js';
	import { ownerVisuallyHidden } from '../../internals/constants.js';
	import RenderElement from '../../../../internal/render-element.svelte';
	import PortalMount from '../../../../internal/portal-mount.svelte';
	import { styleToString } from '../../../../internal/merge-props.js';
	import {
		setPortalContext,
		usePortalContext,
		type FocusManagerState,
	} from './FloatingPortal.svelte.js';

	let {
		render,
		class: className,
		style,
		children,
		container: containerProp,
		portalOwnerRole,
		ref = $bindable(null),
		...elementProps
	}: FloatingPortalProps & { ref?: HTMLElement | null } = $props();

	const attr = createAttribute('portal');

	// useFloatingPortalNode
	const uniqueId = $props.id();
	const portalContext = usePortalContext();

	let containerElement = $state.raw<HTMLElement | ShadowRoot | null>(null);
	let portalNode = $state.raw<HTMLElement | null>(null);
	let containerRef: HTMLElement | ShadowRoot | null = null;

	function setPortalNodeRef(node: HTMLElement | null) {
		if (node !== null) {
			// The effect below sets `portalNode` to null when the container becomes null or changes.
			portalNode = node;
		}
	}

	$effect(() => {
		const parentPortalNode = portalContext?.portalNode;
		// Wait for the container to be resolved if explicitly `null`.
		if (containerProp === null) {
			if (containerRef) {
				containerRef = null;
				portalNode = null;
				containerElement = null;
			}
			return;
		}

		const resolvedContainer =
			(containerProp && (isNode(containerProp) ? containerProp : containerProp.current)) ??
			parentPortalNode ??
			document.body;

		if (resolvedContainer == null) {
			if (containerRef) {
				containerRef = null;
				portalNode = null;
				containerElement = null;
			}
			return;
		}

		if (containerRef !== resolvedContainer) {
			containerRef = resolvedContainer;
			portalNode = null;
			containerElement = resolvedContainer;
		}
	});

	// `id` and `render` can override the generated id; use the rendered value so `aria-owns`
	// never points at an id absent from the DOM.
	const portalNodeId = $derived(
		'id' in elementProps ? (elementProps.id as string | undefined) : uniqueId,
	);

	const contexts = getAllContexts();

	// Mounts the portal node into the container. Children render inside it.
	$effect(() => {
		const target = containerElement;
		if (!target) {
			return undefined;
		}
		// Untracked: the subtree's own reads must not re-run (and remount) this effect.
		const instance = untrack(() =>
			mount(PortalMount, {
				target: target as Element,
				props: { content: portalElement },
				context: contexts,
			}),
		);
		return () => {
			void unmount(instance);
		};
	});

	// FloatingPortal
	const beforeOutsideRef = { current: null as HTMLSpanElement | null };
	const afterOutsideRef = { current: null as HTMLSpanElement | null };
	const beforeInsideRef = { current: null as HTMLSpanElement | null };
	const afterInsideRef = { current: null as HTMLSpanElement | null };

	let focusManagerState = $state.raw<FocusManagerState>(null);
	let focusInsideDisabled = false;

	const modal = $derived(focusManagerState?.modal);
	const open = $derived(focusManagerState?.open);

	const shouldRenderGuards = $derived(
		!!focusManagerState && !focusManagerState.modal && focusManagerState.open && !!portalNode,
	);

	// https://codesandbox.io/s/tabbable-portal-f4tng?file=/src/TabbablePortal.tsx
	$effect(() => {
		const node = portalNode;
		if (!node || modal) {
			return undefined;
		}

		// Make sure elements inside the portal element are tabbable only when the
		// portal has already been focused, either by tabbing into a focus trap
		// element outside or using the mouse.
		function onFocus(event: FocusEvent) {
			if (node && event.relatedTarget && isOutsideEvent(event)) {
				if (event.type === 'focusin') {
					if (focusInsideDisabled) {
						enableFocusInside(node);
						focusInsideDisabled = false;
					}
				} else {
					disableFocusInside(node);
					focusInsideDisabled = true;
				}
			}
		}

		// Listen to the event on the capture phase so they run before the focus
		// trap elements onFocus prop is called.
		return mergeCleanups(
			addEventListener(node, 'focusin', onFocus, true),
			addEventListener(node, 'focusout', onFocus, true),
		);
	});

	$effect(() => {
		if (!portalNode || open !== true || !focusInsideDisabled) {
			return;
		}

		// Restore tabbability before the focus manager's queued focus-on-open step runs.
		enableFocusInside(portalNode);
		focusInsideDisabled = false;
	});

	setPortalContext({
		beforeOutsideRef,
		afterOutsideRef,
		beforeInsideRef,
		afterInsideRef,
		get portalNode() {
			return portalNode;
		},
		setFocusManagerState(state) {
			focusManagerState = state;
		},
	});
</script>

{#snippet portalElement()}
	<RenderElement
		tag="div"
		{render}
		class={className}
		{style}
		bind:ref
		refs={[setPortalNodeRef]}
		props={{ id: uniqueId, [attr]: '', ...elementProps }}
	>
		{#if portalNode}
			{@render children?.()}
		{/if}
	</RenderElement>
{/snippet}

{#if shouldRenderGuards && portalNode}
	<FocusGuard
		data-type="outside"
		refs={[beforeOutsideRef]}
		onfocus={(event) => {
			if (isOutsideEvent(event, portalNode!)) {
				beforeInsideRef.current?.focus();
			} else {
				const domReference = focusManagerState ? focusManagerState.domReference : null;
				const prevTabbable = getPreviousTabbable(domReference);
				prevTabbable?.focus();
			}
		}}
	/>
	<span role={portalOwnerRole} aria-owns={portalNodeId} style={styleToString(ownerVisuallyHidden)}
	></span>
	<FocusGuard
		data-type="outside"
		refs={[afterOutsideRef]}
		onfocus={(event) => {
			if (isOutsideEvent(event, portalNode!)) {
				afterInsideRef.current?.focus();
			} else {
				const domReference = focusManagerState ? focusManagerState.domReference : null;
				const nextTabbable = getNextTabbable(domReference);
				nextTabbable?.focus();

				if (focusManagerState?.closeOnFocusOut) {
					focusManagerState?.onOpenChange(false, createChangeEventDetails(REASONS.focusOut, event));
				}
			}
		}}
	/>
{/if}
