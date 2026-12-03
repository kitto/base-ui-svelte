<!--
	Ported from mui/base-ui packages/react/src/popover/root/PopoverRoot.tsx @ v1.9.0 (`PopoverRoot`).
	A root outside another popover sets up its own floating tree.
-->
<script lang="ts" generics="Payload = unknown">
	import { withBindableOpen } from '../internal/bindable-open.js';
	import FloatingTree from '../base/react/floating-ui-react/components/FloatingTree.component.svelte';
	import PopoverRootInternal from '../base/react/popover/root/PopoverRootInternal.svelte';
	import { usePopoverRootContext } from '../base/react/popover/root/PopoverRootContext.svelte.js';
	import type { PopoverRootProps } from './types.js';

	// Svelte: `open` is bindable (DIVERGENCES.md, "bind:open").
	let { open = $bindable(), ...rest }: PopoverRootProps<Payload> = $props();
	const rootProps = $derived(
		withBindableOpen<PopoverRootProps<Payload>>(
			rest,
			() => open,
			(next) => {
				open = next;
			},
		),
	);

	const isNested = usePopoverRootContext(true) !== undefined;
</script>

{#if isNested}
	<PopoverRootInternal props={rootProps} />
{:else}
	<FloatingTree>
		<PopoverRootInternal props={rootProps} />
	</FloatingTree>
{/if}
