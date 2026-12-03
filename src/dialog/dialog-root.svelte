<!-- Ported from mui/base-ui packages/react/src/dialog/root/DialogRoot.tsx @ v1.9.0 -->
<script lang="ts" generics="Payload = unknown">
	import DialogRootImpl from '../base/react/dialog/root/DialogRootImpl.svelte';
	import type { DialogRootProps } from './types.js';

	let props: DialogRootProps<Payload> = $props();
</script>

<DialogRootImpl mode="dialog" {props} />
