<!-- Svelte port of packages/react/src/filter-dropdown/list/FilterDropdownList.tsx @ v1.9.0 -->
<script lang="ts">
	import { useRenderedId } from '../internals/resolveRenderedId.js';
	import { getTarget } from '../../utils/shadowDom.js';
	import { mergeProps } from '../../../internal/merge-props.js';
	import RenderElement from '../../../internal/render-element.svelte';
	import {
		setFilterDropdownGroupContext,
		useFilterDropdownRootContext,
	} from './FilterDropdownRootContext.svelte.js';
	import { refocusOwner } from './refocusOwner.js';
	import type { FilterDropdownListProps, FilterDropdownListState } from './types.js';

	let {
		render,
		class: className,
		style,
		ref = $bindable(null),
		id: idProp,
		children,
		...elementProps
	}: FilterDropdownListProps = $props();

	const context = useFilterDropdownRootContext();

	const renderedId = $derived(
		useRenderedId({ id: idProp, render }, context.defaultListId, context.setRenderedListId),
	);

	// The list's groups and items belong to this root's query. A nested root's list renders
	// inside an enclosing group, which must not count them as its own members.
	setFilterDropdownGroupContext(null);

	const listState: FilterDropdownListState = {};

	const defaultProps = $derived({
		// Chromium includes scrollable elements in sequential focus navigation by default.
		tabindex: -1,
		id: renderedId[0],
		onfocusin(event: FocusEvent) {
			// A press on the list's own content, such as its background, a group, or a group label,
			// focuses the list.
			const owner = context.focusOwnerRef.current;
			if (owner && event.relatedTarget === owner && getTarget(event) === event.currentTarget) {
				refocusOwner(owner);
			}
		},
		onpointermove() {
			context.setKeyboardModality(false);
		},
		onpointerdown() {
			context.setKeyboardModality(false);
		},
	});
</script>

<RenderElement
	tag="div"
	{render}
	class={className}
	{style}
	state={listState}
	bind:ref
	refs={[renderedId[1]]}
	props={mergeProps(defaultProps, elementProps)}
	{children}
/>
