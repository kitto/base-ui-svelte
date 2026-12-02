<!-- Ported from mui/base-ui packages/react/src/select/list/SelectList.tsx @ v1.9.0 -->
<script lang="ts">
	import { useSelectRootContext } from '../base/react/select/root/SelectRootContext.js';
	import { useSelectPositionerContext } from '../base/react/select/positioner/SelectPositionerContext.js';
	import { styleDisableScrollbar } from '../base/react/utils/styles.js';
	import { LIST_FUNCTIONAL_STYLES } from '../base/react/select/popup/utils.js';
	import { mergeProps } from '../internal/merge-props.js';
	import RenderElement from '../internal/render-element.svelte';
	import type { SelectListProps, SelectListState } from './types.js';

	/**
	 * A container for the select items.
	 * Renders a `<div>` element.
	 *
	 * Documentation: [Base UI Select](https://base-ui.com/react/components/select)
	 */
	let {
		render,
		class: className,
		style,
		ref = $bindable(null),
		children,
		...elementProps
	}: SelectListProps = $props();

	const store = useSelectRootContext();
	const multiple = $derived(store.useState('multiple'));
	const readOnly = $derived(store.useState('readOnly'));
	const positioner = useSelectPositionerContext();

	const hasScrollArrows = $derived(store.useState('hasScrollArrows'));
	const openMethod = $derived(store.useState('openMethod'));
	const id = $derived(store.useState('id'));

	const defaultProps = $derived({
		id: `${id}-list`,
		role: 'listbox',
		'aria-multiselectable': multiple || undefined,
		'aria-readonly': readOnly || undefined,
		onscroll(event: Event) {
			store.context.scrollHandlerRef.current?.(event.currentTarget as HTMLDivElement);
		},
		...(positioner.alignItemWithTriggerActive && {
			style: LIST_FUNCTIONAL_STYLES,
		}),
		class: hasScrollArrows && openMethod !== 'touch' ? styleDisableScrollbar.className : undefined,
	});

	const setListElement = store.useStateSetter('listElement');

	const listState: SelectListState = {};
</script>

<RenderElement
	tag="div"
	{render}
	class={className}
	{style}
	state={listState}
	bind:ref
	refs={[setListElement as (element: HTMLElement | null) => void]}
	props={mergeProps(defaultProps, elementProps)}
	{children}
/>
