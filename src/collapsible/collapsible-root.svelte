<!-- Ported from mui/base-ui packages/react/src/collapsible/root/CollapsibleRoot.tsx @ v1.9.0 -->
<script lang="ts">
	import { useCollapsibleRoot } from '../base/react/collapsible/root/useCollapsibleRoot.svelte.js';
	import { setCollapsibleRootContext } from '../base/react/collapsible/root/CollapsibleRootContext.js';
	import { collapsibleStateAttributesMapping } from '../base/react/collapsible/root/stateAttributesMapping.js';
	import RenderElement from '../internal/render-element.svelte';
	import type {
		CollapsibleRootChangeEventDetails,
		CollapsibleRootProps,
		CollapsibleRootState,
	} from './types.js';

	/**
	 * Groups all parts of the collapsible.
	 * Renders a `<div>` element.
	 *
	 * Documentation: [Base UI Collapsible](https://base-ui.com/react/components/collapsible)
	 */
	let {
		render,
		class: className,
		defaultOpen = false,
		disabled = false,
		onOpenChange: onOpenChangeProp,
		open,
		style,
		ref = $bindable(null),
		children,
		...elementProps
	}: CollapsibleRootProps = $props();

	const uid = $props.id();

	function onOpenChange(nextOpen: boolean, eventDetails: CollapsibleRootChangeEventDetails) {
		onOpenChangeProp?.(nextOpen, eventDetails);
	}

	const collapsible = useCollapsibleRoot(
		() => ({
			open,
			defaultOpen,
			onOpenChange,
			disabled,
		}),
		uid,
	);

	const rootState: CollapsibleRootState = $derived({
		open: collapsible.open,
		disabled: collapsible.disabled,
		transitionStatus: collapsible.transitionStatus,
	});

	setCollapsibleRootContext({
		get defaultPanelId() {
			return collapsible.defaultPanelId;
		},
		get disabled() {
			return collapsible.disabled;
		},
		handleTrigger: collapsible.handleTrigger,
		get mounted() {
			return collapsible.mounted;
		},
		get open() {
			return collapsible.open;
		},
		get panelId() {
			return collapsible.panelId;
		},
		setMounted: collapsible.setMounted,
		setOpen: collapsible.setOpen,
		setPanelIdState: collapsible.setPanelIdState,
		get transitionStatus() {
			return collapsible.transitionStatus;
		},
		onOpenChange,
		get state() {
			return rootState;
		},
	});
</script>

{#snippet content()}
	{@render children?.(rootState)}
{/snippet}

<RenderElement
	tag="div"
	{render}
	class={className}
	{style}
	state={rootState}
	bind:ref
	stateAttributesMapping={collapsibleStateAttributesMapping}
	props={elementProps}
	children={content}
/>
