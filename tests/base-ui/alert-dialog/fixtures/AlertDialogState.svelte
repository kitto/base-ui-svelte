<!--
	Ported from the AlertDialogState fixture in mui/base-ui
	packages/react/src/alert-dialog/root/AlertDialogRoot.test.tsx @ v1.9.0.
-->
<script lang="ts">
	import type { HTMLAttributes } from 'svelte/elements';
	import { useDialogRootContext } from '../../../../src/base/react/dialog/root/DialogRootContext.svelte.js';

	let props: HTMLAttributes<HTMLDivElement> = $props();

	const store = useDialogRootContext();
	const modal = $derived(store.useState('modal'));
	const disablePointerDismissal = $derived(store.useState('disablePointerDismissal'));
	const role = $derived(store.useState('role'));
</script>

<div
	{...props}
	data-modal={String(modal)}
	data-disable-pointer-dismissal={String(disablePointerDismissal)}
	data-role={role}
></div>
