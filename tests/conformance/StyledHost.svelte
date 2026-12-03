<!--
	Renders a `<style>` tag with `css` before `Component`, for shared suites whose React fixtures
	inject keyframes with `dangerouslySetInnerHTML`.
-->
<script lang="ts">
	import type { Component as ComponentType } from 'svelte';
	import type { Attachment } from 'svelte/attachments';

	let {
		css,
		Component,
		componentProps,
	}: { css: string; Component: ComponentType<any>; componentProps: Record<string, unknown> } =
		$props();

	// A `<style>` element with `css` as its text, inserted ahead of the component's content.
	const styleTag: Attachment<HTMLDivElement> = (node) => {
		const style = node.ownerDocument.createElement('style');
		style.textContent = css;
		node.prepend(style);
		return () => style.remove();
	};
</script>

<div {@attach styleTag}>
	<Component {...componentProps} />
</div>
