<!--
	Stand-in for Base UI's `UnstableRefThumb` test component, which recreates its merged host ref on
	every render. Here the host attachment is a new function each time the props change.
-->
<script lang="ts">
	import type { RenderProps } from '../../../../src/internal/render.js';

	let { props }: { props: RenderProps } = $props();

	let internalRef: HTMLDivElement | null = null;

	const merged = $derived.by(() => {
		void props;
		return (node: HTMLDivElement) => {
			internalRef = node;
			return () => {
				internalRef = null;
			};
		};
	});
</script>

<div {...props} {@attach merged}>{@render props.children?.()}</div>
