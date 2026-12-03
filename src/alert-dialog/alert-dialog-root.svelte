<!-- Ported from mui/base-ui packages/react/src/alert-dialog/root/AlertDialogRoot.tsx @ v1.9.0 -->
<script lang="ts" generics="Payload = unknown">
	import DialogRootImpl from '../base/react/dialog/root/DialogRootImpl.svelte';
	import type { DialogRootProps } from '../dialog/types.js';
	import type { AlertDialogRootProps } from './types.js';

	let props: AlertDialogRootProps<Payload> = $props();
</script>

<DialogRootImpl mode="alert-dialog" props={props as DialogRootProps<Payload>} />
