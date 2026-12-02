<!--
	Ported from mui/base-ui packages/react/src/number-field/scrub-area-cursor/NumberFieldScrubAreaCursor.tsx @ v1.9.0
	Svelte: `ReactDOM.createPortal(element, body)` is a ref that moves the element into the owner
	document's body.
-->
<script lang="ts">
	import { platform } from '../base/utils/platform/index.js';
	import { ownerDocument } from '../base/utils/owner.js';
	import { useNumberFieldRootContext } from '../base/react/number-field/root/NumberFieldRootContext.js';
	import { useNumberFieldScrubAreaContext } from '../base/react/number-field/scrub-area/NumberFieldScrubAreaContext.js';
	import { stateAttributesMapping } from '../base/react/number-field/utils/stateAttributesMapping.js';
	import { mergeProps } from '../internal/merge-props.js';
	import RenderElement from '../internal/render-element.svelte';
	import type { NumberFieldScrubAreaCursorProps } from './types.js';

	const CURSOR_STYLE = 'position: fixed; top: 0; left: 0; pointer-events: none';

	/**
	 * A custom element to display instead of the native cursor while using the scrub area.
	 * Renders a `<span>` element.
	 *
	 * This component uses the [Pointer Lock API](https://developer.mozilla.org/en-US/docs/Web/API/Pointer_Lock_API), which may prompt the browser to display a related notification. It is disabled
	 * in Safari to avoid a layout shift that this notification causes there.
	 *
	 * Documentation: [Base UI Number Field](https://base-ui.com/react/components/number-field)
	 */
	let {
		render,
		class: className,
		style,
		ref = $bindable(null),
		children,
		...elementProps
	}: NumberFieldScrubAreaCursorProps = $props();

	const context = useNumberFieldRootContext();
	const scrubAreaContext = useNumberFieldScrubAreaContext();

	const shouldRender = $derived(
		scrubAreaContext.isScrubbing &&
			!platform.engine.webkit &&
			!scrubAreaContext.isTouchInput &&
			!scrubAreaContext.isPointerLockDenied,
	);

	function portalToBody(node: HTMLElement | null) {
		if (!node) {
			return undefined;
		}
		ownerDocument(node).body.appendChild(node);
		// Svelte skips removing a destroyed block's nested DOM once its ancestor is removed, which
		// leaves a moved node behind, so take it out here.
		return () => {
			node.remove();
		};
	}
</script>

<RenderElement
	tag="span"
	enabled={shouldRender}
	{render}
	class={className}
	{style}
	state={context.state}
	bind:ref
	refs={[portalToBody, scrubAreaContext.scrubAreaCursorRef]}
	{stateAttributesMapping}
	props={mergeProps({ role: 'presentation', style: CURSOR_STYLE }, elementProps)}
	{children}
/>
