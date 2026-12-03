<!-- Ported from mui/base-ui packages/react/src/combobox/group/ComboboxGroup.tsx @ v1.9.0 -->
<script lang="ts">
	import { setComboboxGroupContext } from '../base/react/combobox/group/ComboboxGroupContext.js';
	import {
		setGroupCollectionContext,
		useGroupCollectionContext,
	} from '../base/react/combobox/collection/GroupCollectionContext.js';
	import { useComboboxRootContext } from '../base/react/combobox/root/ComboboxRootContext.js';
	import { mergeProps } from '../internal/merge-props.js';
	import RenderElement from '../internal/render-element.svelte';
	import type { ComboboxGroupProps, ComboboxGroupState } from './types.js';

	/**
	 * Groups related items with the corresponding label.
	 * Renders a `<div>` element.
	 *
	 * Documentation: [Base UI Combobox](https://base-ui.com/react/components/combobox)
	 */
	let {
		render,
		class: className,
		style,
		items,
		ref = $bindable(null),
		children,
		...elementProps
	}: ComboboxGroupProps = $props();

	const store = useComboboxRootContext();
	const grid = $derived(store.useState('grid'));

	let labelId = $state<string | undefined>(undefined);

	setComboboxGroupContext({
		get labelId() {
			return labelId;
		},
		setLabelId(value) {
			labelId = typeof value === 'function' ? value(labelId) : value;
		},
		get items() {
			return items;
		},
	});

	// Svelte: React wraps the children in a provider only while `items` is set. Contexts are
	// fixed at init here, so the group always provides one that falls back to the enclosing
	// group's items, or to none, which makes a Collection read the root's filtered items.
	const outerGroupCollection = useGroupCollectionContext();
	setGroupCollectionContext({
		get items() {
			return items ?? outerGroupCollection?.items ?? null;
		},
	});

	const groupState: ComboboxGroupState = {};
</script>

<RenderElement
	tag="div"
	{render}
	class={className}
	{style}
	state={groupState}
	bind:ref
	props={mergeProps(
		{
			// `group` is not a valid owned element of `grid`, and `row` must be owned
			// by `grid`, `rowgroup`, or `treegrid`.
			role: grid ? 'rowgroup' : 'group',
			'aria-labelledby': labelId,
		},
		elementProps,
	)}
	{children}
/>
