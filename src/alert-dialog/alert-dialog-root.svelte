<!-- Ported from mui/base-ui packages/react/src/alert-dialog/root/AlertDialogRoot.tsx @ v1.9.0 -->
<script lang="ts" generics="Payload = unknown">
	import { withBindableOpen } from '../internal/bindable-open.js';
	import DialogRootImpl from '../base/react/dialog/root/DialogRootImpl.svelte';
	import type { DialogRootProps } from '../dialog/types.js';
	import type { AlertDialogRootProps } from './types.js';

	// Svelte: `open` is bindable (DIVERGENCES.md, "bind:open").
	let { open = $bindable(), ...rest }: AlertDialogRootProps<Payload> = $props();
	const rootProps = $derived(
		withBindableOpen<AlertDialogRootProps<Payload>>(
			rest,
			() => open,
			(next) => {
				open = next;
			},
		),
	);
</script>

<DialogRootImpl mode="alert-dialog" props={rootProps as DialogRootProps<Payload>} />
