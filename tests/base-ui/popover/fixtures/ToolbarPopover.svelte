<!-- `ToolbarPopover` from Base UI's PopoverPopup.test.tsx @ v1.9.0. -->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { Popover, Toolbar } from '../../../../src/index.js';

	let { children }: { children?: Snippet } = $props();
</script>

<Toolbar.Root>
	<Toolbar.Button>First</Toolbar.Button>
	<Popover.Root>
		<Toolbar.Button>
			{#snippet render({ children: label, ...props })}
				<Popover.Trigger {...props}>{@render label?.()}</Popover.Trigger>
			{/snippet}
			Open
		</Toolbar.Button>
		<Popover.Portal>
			<Popover.Positioner>
				<Popover.Popup>{@render children?.()}</Popover.Popup>
			</Popover.Positioner>
		</Popover.Portal>
	</Popover.Root>
	<Toolbar.Button>Last</Toolbar.Button>
</Toolbar.Root>
