<!--
	Host for positionerConformanceTests. Wraps `Component` in a DirectionProvider when `direction`
	is set and in a `<div style={wrapperStyle}>` when that is set. With `api`, it owns the root's
	`open` state like the React fixture's `useState`; with `viewportToggle`, it renders the
	"Toggle Viewport" button after the component.
-->
<script lang="ts">
	import type { Component as ComponentType } from 'svelte';
	import { DirectionProvider } from '../../src/index.js';

	let {
		direction,
		wrapperStyle,
		api,
		viewportToggle = false,
		Component,
		componentProps,
	}: {
		direction?: 'ltr' | 'rtl';
		wrapperStyle?: string;
		api?: { setOpen?: (open: boolean) => void };
		viewportToggle?: boolean;
		Component: ComponentType<any>;
		componentProps: Record<string, any>;
	} = $props();

	let open = $state(false);
	let showViewport = $state(false);
	// svelte-ignore state_referenced_locally
	if (api) {
		api.setOpen = (value) => {
			open = value;
		};
	}

	const resolvedProps = $derived({
		...componentProps,
		...(api ? { root: { ...componentProps.root, open } } : {}),
		...(viewportToggle ? { viewport: showViewport } : {}),
	});
</script>

{#snippet component()}
	{#if direction}
		<DirectionProvider {direction}>
			<Component {...resolvedProps} />
		</DirectionProvider>
	{:else}
		<Component {...resolvedProps} />
	{/if}
{/snippet}

{#if wrapperStyle}
	<div style={wrapperStyle}>{@render component()}</div>
{:else}
	{@render component()}
{/if}
{#if viewportToggle}
	<!-- Rendered after the anchor to keep the anchor at the viewport origin. -->
	<button type="button" onclick={() => (showViewport = !showViewport)}>Toggle Viewport</button>
{/if}
