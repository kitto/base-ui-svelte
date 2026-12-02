<!-- Ported from mui/base-ui packages/react/src/accordion/item/AccordionItem.tsx @ v1.9.0 -->
<script lang="ts">
	import { useBaseUiId } from '../base/react/internals/useBaseUiId.js';
	import { useCollapsibleRoot } from '../base/react/collapsible/root/useCollapsibleRoot.svelte.js';
	import { setCollapsibleRootContext } from '../base/react/collapsible/root/CollapsibleRootContext.js';
	import { useCompositeListItem } from '../base/react/internals/composite/list/useCompositeListItem.svelte.js';
	import { useAccordionRootContext } from '../base/react/accordion/root/AccordionRootContext.js';
	import { setAccordionItemContext } from '../base/react/accordion/item/AccordionItemContext.js';
	import { accordionStateAttributesMapping } from '../base/react/accordion/item/stateAttributesMapping.js';
	import RenderElement from '../internal/render-element.svelte';
	import type { SetStateAction } from '../base/shims/react.js';
	import type {
		CollapsibleRootChangeEventDetails,
		CollapsibleRootState,
	} from '../collapsible/types.js';
	import type { AccordionItemProps, AccordionItemState } from './types.js';

	/**
	 * Groups an accordion header with the corresponding panel.
	 * Renders a `<div>` element.
	 *
	 * Documentation: [Base UI Accordion](https://base-ui.com/react/components/accordion)
	 */
	let {
		class: className,
		disabled: disabledProp = false,
		onOpenChange: onOpenChangeProp,
		render,
		value: valueProp,
		style,
		ref = $bindable(null),
		children,
		...elementProps
	}: AccordionItemProps = $props();

	const uid = $props.id();

	const listItem = useCompositeListItem();

	const root = useAccordionRootContext();

	const fallbackValue = useBaseUiId(undefined, uid);

	const value = $derived(valueProp ?? fallbackValue);

	const disabled = $derived(disabledProp || root.disabled);

	const isOpen = $derived(root.value.includes(value));

	function onOpenChange(nextOpen: boolean, eventDetails: CollapsibleRootChangeEventDetails) {
		onOpenChangeProp?.(nextOpen, eventDetails);

		if (eventDetails.isCanceled) {
			return;
		}

		root.handleValueChange(value, nextOpen, eventDetails);
	}

	const collapsible = useCollapsibleRoot(
		() => ({
			open: isOpen,
			onOpenChange,
			disabled,
		}),
		`${uid}-panel`,
	);

	const collapsibleState: CollapsibleRootState = $derived({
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
			return collapsibleState;
		},
	});

	const itemState: AccordionItemState = $derived({
		...root.state,
		hidden: !isOpen && !collapsible.mounted,
		index: listItem.index,
		disabled,
		open: isOpen,
	});

	const defaultTriggerId = useBaseUiId(undefined, `${uid}-trigger`);
	// `undefined` uses the initial generated fallback; `null` means the trigger unmounted.
	let registeredTriggerId = $state<string | null | undefined>();
	const triggerId = $derived(
		registeredTriggerId === null ? undefined : (registeredTriggerId ?? defaultTriggerId),
	);

	function setTriggerId(action: SetStateAction<string | null | undefined>) {
		registeredTriggerId = typeof action === 'function' ? action(registeredTriggerId) : action;
	}

	setAccordionItemContext({
		defaultTriggerId,
		get open() {
			return isOpen;
		},
		get state() {
			return itemState;
		},
		setTriggerId,
		get triggerId() {
			return triggerId;
		},
	});
</script>

{#snippet content()}
	{@render children?.(itemState)}
{/snippet}

<RenderElement
	tag="div"
	{render}
	class={className}
	{style}
	state={itemState}
	bind:ref
	refs={[listItem.ref]}
	stateAttributesMapping={accordionStateAttributesMapping}
	props={elementProps}
	children={content}
/>
