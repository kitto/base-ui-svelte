<!-- `Popup` from Base UI's MenuRoot.triggerless.test.tsx: a portal positioned against the body. -->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { Menu } from '../../../../src/index.js';

	let { children, ...props }: { children?: Snippet; keepMounted?: boolean } = $props();
</script>

<Menu.Portal {...props}>
	<Menu.Positioner anchor={document.body}>
		<Menu.Popup>{@render children?.()}</Menu.Popup>
	</Menu.Positioner>
</Menu.Portal>
