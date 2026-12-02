<!--
	Svelte port of the containers `usePopupViewport` renders in
	packages/react/src/utils/usePopupViewport.tsx @ v1.9.0. The previous container is filled
	imperatively with a DOM clone of the last content; the current one is remounted when its key
	changes.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { inertValue } from '../../utils/inertValue.js';
	import * as CommonPopupCssVars from './CommonPopupCssVars.js';
	import type { UsePopupViewportResult } from './usePopupViewport.svelte.js';

	let {
		viewport,
		children,
	}: {
		viewport: UsePopupViewportResult;
		children?: Snippet | undefined;
	} = $props();

	function attachCurrent(node: HTMLDivElement) {
		viewport.currentContainerRef(node);
		return () => viewport.currentContainerRef(null);
	}

	function attachPrevious(node: HTMLDivElement) {
		viewport.previousContainerRef(node);
		return () => viewport.previousContainerRef(null);
	}

	const previousStyle = $derived.by(() => {
		const dimensions = viewport.previousContentDimensions;
		const size = dimensions
			? `${CommonPopupCssVars.popupWidth}: ${dimensions.width}px; ${CommonPopupCssVars.popupHeight}: ${dimensions.height}px; `
			: '';
		return `${size}position: absolute;`;
	});
</script>

{#if viewport.transitioning}
	<div
		data-previous
		inert={inertValue(true)}
		style={previousStyle}
		data-ending-style={viewport.showStartingStyleAttribute ? undefined : ''}
		{@attach attachPrevious}
	></div>
{/if}
{#key viewport.currentContentKey}
	<div
		data-current
		data-starting-style={viewport.transitioning && viewport.showStartingStyleAttribute
			? ''
			: undefined}
		{@attach attachCurrent}
	>
		{@render children?.()}
	</div>
{/key}
