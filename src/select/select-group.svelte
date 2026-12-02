<!-- Ported from mui/base-ui packages/react/src/select/group/SelectGroup.tsx @ v1.9.0 -->
<script lang="ts">
	import { setSelectGroupContext } from '../base/react/select/group/SelectGroupContext.js';
	import { mergeProps } from '../internal/merge-props.js';
	import RenderElement from '../internal/render-element.svelte';
	import type { SelectGroupProps, SelectGroupState } from './types.js';

	/**
	 * Groups related select items with the corresponding label.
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
	}: SelectGroupProps = $props();

	let labelId = $state<string | undefined>(undefined);

	setSelectGroupContext({
		get labelId() {
			return labelId;
		},
		setLabelId(value) {
			labelId = typeof value === 'function' ? value(labelId) : value;
		},
	});

	const groupState: SelectGroupState = {};
</script>

<RenderElement
	tag="div"
	{render}
	class={className}
	{style}
	state={groupState}
	bind:ref
	props={mergeProps({ role: 'group', 'aria-labelledby': labelId }, elementProps)}
	{children}
/>
