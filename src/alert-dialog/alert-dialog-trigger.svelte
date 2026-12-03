<!--
	Ported from mui/base-ui packages/react/src/alert-dialog/trigger/AlertDialogTrigger.tsx @ v1.9.0
	Base UI re-exports DialogTrigger, typed to take an alert dialog handle. Markup only infers
	`Payload` for a generic component, so this is a thin generic wrapper around Dialog.Trigger.
-->
<script lang="ts" generics="Payload = unknown">
	import DialogTrigger from '../dialog/dialog-trigger.svelte';
	import type { DialogTriggerProps } from '../dialog/types.js';
	import type { AlertDialogTriggerProps } from './types.js';

	let { ref = $bindable(null), ...props }: AlertDialogTriggerProps<Payload> = $props();
</script>

<DialogTrigger bind:ref {...props as DialogTriggerProps<Payload>} />
