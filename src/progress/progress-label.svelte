<!-- Ported from mui/base-ui packages/react/src/progress/label/ProgressLabel.tsx @ v1.9.0 -->
<script lang="ts">
	import { useRegisteredLabelId } from '../base/react/utils/useRegisteredLabelId.svelte.js';
	import { useProgressRootContext } from '../base/react/progress/root/ProgressRootContext.js';
	import { progressStateAttributesMapping } from '../base/react/progress/root/stateAttributesMapping.js';
	import { mergeProps } from '../internal/merge-props.js';
	import RenderElement from '../internal/render-element.svelte';
	import type { ProgressLabelProps } from './types.js';

	/**
	 * An accessible label for the progress bar.
	 * Renders a `<span>` element.
	 *
	 * Documentation: [Base UI Progress](https://base-ui.com/react/components/progress)
	 */
	let {
		render,
		class: className,
		style,
		id: idProp,
		ref = $bindable(null),
		children,
		...elementProps
	}: ProgressLabelProps = $props();

	const uid = $props.id();

	const context = useProgressRootContext();

	const id = useRegisteredLabelId(() => idProp ?? undefined, context.setLabelId, uid);
</script>

<RenderElement
	tag="span"
	{render}
	class={className}
	{style}
	state={context.state}
	bind:ref
	stateAttributesMapping={progressStateAttributesMapping}
	props={mergeProps({ id: id(), role: 'presentation' }, elementProps)}
	{children}
/>
