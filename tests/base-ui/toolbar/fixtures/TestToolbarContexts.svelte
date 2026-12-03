<!-- Stands in for Base UI's `<ToolbarRootContext.Provider value={testToolbarContext}>` around
     `<CompositeRootContext.Provider value={testCompositeContext}>` in the Toolbar part tests. -->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { NOOP } from '../../../../src/base/utils/empty.js';
	import { setToolbarRootContext } from '../../../../src/base/react/toolbar/root/ToolbarRootContext.svelte.js';
	import { setCompositeRootContext } from '../../../../src/base/react/internals/composite/root/CompositeRootContext.svelte.js';

	let { children }: { children?: Snippet } = $props();

	setToolbarRootContext({
		disabled: false,
		orientation: 'horizontal',
	});

	setCompositeRootContext({
		highlightedIndex: 0,
		onHighlightedIndexChange: NOOP,
		highlightItemOnHover: false,
		relayKeyboardEvent: NOOP,
	});
</script>

{@render children?.()}
