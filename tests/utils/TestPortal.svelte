<!--
	Test stand-in for `ReactDOM.createPortal(children, container)`: renders `children` into
	`container` and keeps the caller's context, as a React portal keeps the React tree.
-->
<script lang="ts">
	import { getAllContexts, mount, unmount, type Snippet } from 'svelte';
	import PortalMount from '../../src/internal/portal-mount.svelte';

	let { container, children }: { container: Element | ShadowRoot; children: Snippet } = $props();

	const context = getAllContexts();

	$effect(() => {
		const instance = mount(PortalMount, {
			target: container,
			context,
			props: { content: children },
		});
		return () => {
			void unmount(instance);
		};
	});
</script>
