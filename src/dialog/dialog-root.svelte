<!-- Ported from mui/base-ui packages/react/src/dialog/root/DialogRoot.tsx @ v1.9.0 -->
<script lang="ts" generics="Payload = unknown">
	import { withBindableOpen } from '../internal/bindable-open.js';
	import DialogRootImpl from '../base/react/dialog/root/DialogRootImpl.svelte';
	import type { DialogRootProps } from './types.js';

	// Svelte: `open` is bindable (DIVERGENCES.md, "bind:open").
	let { open = $bindable(), ...rest }: DialogRootProps<Payload> = $props();
	const rootProps = $derived(
		withBindableOpen<DialogRootProps<Payload>>(
			rest,
			() => open,
			(next) => {
				open = next;
			},
		),
	);
</script>

<DialogRootImpl mode="dialog" props={rootProps} />
