<!--
	Ported from mui/base-ui packages/react/src/navigation-menu/content/NavigationMenuContent.tsx @ v1.9.0.
	Svelte: `ReactDOM.createPortal` mounts the content into the viewport with `mount()` and this
	part's context, as FloatingPortal does.
-->
<script lang="ts">
	import { getAllContexts, mount, unmount, untrack } from 'svelte';
	import { inertValue } from '../base/utils/inertValue.js';
	import { EMPTY_OBJECT } from '../base/utils/empty.js';
	import { useIsoLayoutEffect } from '../base/utils/useIsoLayoutEffect.svelte.js';
	import FloatingNode from '../base/react/floating-ui-react/components/FloatingNode.svelte';
	import { contains, getTarget } from '../base/react/floating-ui-react/utils.js';
	import {
		useNavigationMenuRootContext,
		useNavigationMenuTreeContext,
	} from '../base/react/navigation-menu/root/NavigationMenuRootContext.svelte.js';
	import { useNavigationMenuItemContext } from '../base/react/navigation-menu/item/NavigationMenuItemContext.svelte.js';
	import { useTransitionStatus } from '../base/react/internals/useTransitionStatus.svelte.js';
	import { useOpenChangeComplete } from '../base/react/internals/useOpenChangeComplete.svelte.js';
	import { transitionStatusMapping } from '../base/react/internals/stateAttributesMapping.js';
	import type { StateAttributesMapping } from '../internal/render.js';
	import CompositeRoot from '../base/react/internals/composite/root/CompositeRoot.svelte';
	import { popupStateMapping } from '../base/react/utils/popupStateMapping.js';
	import * as NavigationMenuContentDataAttributes from '../base/react/navigation-menu/content/NavigationMenuContentDataAttributes.js';
	import PortalMount from '../internal/portal-mount.svelte';
	import type { NavigationMenuContentProps, NavigationMenuContentState } from './types.js';

	const stateAttributesMapping: StateAttributesMapping<NavigationMenuContentState> = {
		...popupStateMapping,
		...transitionStatusMapping,
		activationDirection(value) {
			if (!value) {
				return null;
			}
			return {
				[NavigationMenuContentDataAttributes.activationDirection]: value,
			};
		},
	};

	let {
		render,
		class: className,
		style,
		keepMounted = false,
		ref = $bindable(null),
		children,
		...elementProps
	}: NavigationMenuContentProps = $props();

	const root = useNavigationMenuRootContext();
	const item = useNavigationMenuItemContext();
	const getNodeId = useNavigationMenuTreeContext();

	const open = $derived(root.mounted && root.value === item.value);

	const contentRef = { current: null as HTMLDivElement | null };

	let hasMountedInPortal = $state(false);
	let focusInside = $state(false);

	const transition = useTransitionStatus(() => open);
	const mounted = $derived(transition.mounted);
	const transitionStatus = $derived(transition.transitionStatus);

	// If the popup unmounts before the content's exit animation completes, reset the internal
	// mounted state so the next open can re-enter via `transitionStatus="starting"`.
	$effect.pre(() => {
		if (mounted && !root.mounted) {
			untrack(() => transition.setMounted(false));
		}
	});

	useOpenChangeComplete(() => ({
		ref: contentRef,
		open,
		onComplete() {
			if (!untrack(() => open)) {
				transition.setMounted(false);
			}
		},
	}));

	// When a content re-enters while still mounted (e.g. switching top-level triggers
	// back before the exit animation completes), the DOM element hasn't changed so the
	// callback ref won't fire again. Ensure the shared ref is updated so the
	// MutationObserver in the trigger watches the correct content element.
	useIsoLayoutEffect(
		() => {
			if (open && contentRef.current) {
				root.currentContentRef.current = contentRef.current;
			}
		},
		() => [open, root.currentContentRef],
	);

	const contentState: NavigationMenuContentState = $derived({
		open,
		transitionStatus,
		activationDirection: root.activationDirection,
	});

	function setContentRef(node: HTMLElement | null) {
		contentRef.current = node as HTMLDivElement | null;
	}

	function handleCurrentContentRef(node: HTMLElement | null) {
		// Inactive `keepMounted` content also mounts in the viewport; only the
		// active content can own the shared sizing observer target.
		if (node && untrack(() => open)) {
			root.currentContentRef.current = node as HTMLDivElement;
		}
	}

	const commonProps = {
		onfocusin(event: FocusEvent) {
			const target = getTarget(event) as Element | null;
			if (target?.hasAttribute('data-base-ui-focus-guard')) {
				return;
			}
			focusInside = true;
		},
		onfocusout(event: FocusEvent) {
			if (!contains(event.currentTarget as Element, event.relatedTarget as Element | null)) {
				focusInside = false;
			}
		},
	};

	const defaultProps = $derived(
		!open && mounted
			? {
					style: { position: 'absolute', top: 0, left: 0 },
					inert: inertValue(!focusInside),
					...commonProps,
				}
			: commonProps,
	);

	const portalContainer = $derived(root.viewportTargetElement || root.viewportElement);
	const hidden = $derived(keepMounted && !mounted);
	const mountedInPortal = $derived(hasMountedInPortal || (keepMounted && !!portalContainer));
	const shouldRenderInline = $derived(keepMounted && !portalContainer && !mountedInPortal);

	$effect.pre(() => {
		if (keepMounted && portalContainer && !hasMountedInPortal) {
			hasMountedInPortal = true;
		}
	});

	const shouldRenderPortal = $derived(!!portalContainer && (mounted || keepMounted));

	const contexts = getAllContexts();

	// Pre, so the content is in the viewport before the trigger's effects measure the popup, as
	// React renders the portal in the commit whose layout effects measure it.
	$effect.pre(() => {
		const target = portalContainer;
		if (shouldRenderInline || !shouldRenderPortal || !target) {
			return undefined;
		}
		// Untracked: the subtree's own reads must not re-run (and remount) this effect.
		const instance = untrack(() =>
			mount(PortalMount, {
				target,
				props: { content: portalContent },
				context: contexts,
			}),
		);
		return () => {
			void unmount(instance);
		};
	});
</script>

{#snippet portalContent()}
	<FloatingNode id={getNodeId()}>
		<CompositeRoot
			{render}
			class={className}
			{style}
			state={contentState}
			bind:ref
			refs={[setContentRef, handleCurrentContentRef]}
			props={[defaultProps, hidden ? { hidden: true } : EMPTY_OBJECT, elementProps]}
			{stateAttributesMapping}
			{children}
		/>
	</FloatingNode>
{/snippet}

{#if shouldRenderInline}
	<CompositeRoot
		{render}
		class={className}
		{style}
		state={contentState}
		bind:ref
		props={[defaultProps, { hidden: true }, elementProps]}
		{stateAttributesMapping}
		{children}
	/>
{/if}
