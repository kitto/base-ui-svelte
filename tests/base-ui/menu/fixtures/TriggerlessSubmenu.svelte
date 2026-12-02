<!-- `Submenu` from Base UI's MenuRoot.triggerless.test.tsx. -->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { Menu } from '../../../../src/index.js';

	let {
		label,
		children,
		openOnHover = false,
		...props
	}: {
		label: string;
		children?: Snippet;
		openOnHover?: boolean;
		[key: string]: unknown;
	} = $props();
</script>

<Menu.SubmenuRoot {...props}>
	<Menu.SubmenuTrigger {openOnHover} delay={0}>{label}</Menu.SubmenuTrigger>
	<Menu.Portal>
		<Menu.Positioner>
			<Menu.Popup>{@render children?.()}</Menu.Popup>
		</Menu.Positioner>
	</Menu.Portal>
</Menu.SubmenuRoot>
