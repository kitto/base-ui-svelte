<!--
	Renders a `<style>` tag with `css` before `Component`, for shared suites whose React fixtures
	inject keyframes with `dangerouslySetInnerHTML`.
-->
<script lang="ts">
	import type { Component as ComponentType } from 'svelte';

	let {
		css,
		Component,
		componentProps,
	}: { css: string; Component: ComponentType<any>; componentProps: Record<string, unknown> } =
		$props();
</script>

<div>
	{@html `<style>${css}</style>`}
	<Component {...componentProps} />
</div>
