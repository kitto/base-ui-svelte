<!--
	Host for viewportConformanceTests. Renders `css` in a `<style>` ahead of `Component`, wraps it in
	a DirectionProvider when `direction` is set, and, with `controlled`, owns the root's `open`
	state like the React fixture's `useState` and exposes its setter on `api`.
-->
<script lang="ts">
	import type { Component as ComponentType } from 'svelte';
	import type { Attachment } from 'svelte/attachments';
	import { DirectionProvider } from '../../src/index.js';

	let {
		css = '',
		direction,
		controlled = false,
		api,
		Component,
		componentProps,
	}: {
		css?: string;
		direction?: 'ltr' | 'rtl';
		controlled?: boolean;
		api?: { setOpen?: (open: boolean) => void };
		Component: ComponentType<any>;
		componentProps: Record<string, any>;
	} = $props();

	let open = $state(false);
	// svelte-ignore state_referenced_locally
	if (api) {
		api.setOpen = (value) => {
			open = value;
		};
	}

	const resolvedProps = $derived(
		controlled
			? {
					...componentProps,
					root: {
						...componentProps.root,
						open,
						onOpenChange: (value: boolean) => {
							open = value;
						},
					},
				}
			: componentProps,
	);

	const styleTag: Attachment<HTMLDivElement> = (node) => {
		const style = node.ownerDocument.createElement('style');
		style.textContent = css;
		node.prepend(style);
		return () => style.remove();
	};
</script>

<div {@attach styleTag}>
	{#if direction}
		<DirectionProvider {direction}>
			<Component {...resolvedProps} />
		</DirectionProvider>
	{:else}
		<Component {...resolvedProps} />
	{/if}
</div>
