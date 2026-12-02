<!--
	Ported from the MultipleDetachedTriggersDialog fixture in mui/base-ui
	packages/react/src/dialog/root/DialogRoot.test.tsx @ v1.9.0.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { Dialog } from '../../../../src/index.js';
	import Content from './Content.svelte';
	import ContainedTriggerDialog from './ContainedTriggerDialog.svelte';

	let props: {
		rootProps?: Record<string, any>;
		triggerProps?: Record<string, any>;
		portalProps?: Record<string, any>;
		popupProps?: Record<string, any>;
		includeBackdrop?: boolean;
		triggerWrapper?: Snippet<[trigger: Snippet<[Record<string, any>?]>]> | undefined;
	} = $props();

	const dialogHandle = Dialog.createHandle();
	const { children: triggerChildren, ...restTriggerProps } = $derived(props.triggerProps ?? {});
</script>

{#snippet trigger(wrapperProps: Record<string, any> = {})}
	<Dialog.Trigger
		data-testid="trigger"
		{...restTriggerProps}
		{...wrapperProps}
		handle={dialogHandle}
	>
		{#if triggerChildren}<Content of={triggerChildren} />{:else}Open{/if}
	</Dialog.Trigger>
{/snippet}

{#if props.triggerWrapper}{@render props.triggerWrapper(trigger)}{:else}{@render trigger()}{/if}
<Dialog.Trigger data-testid="trigger-2" handle={dialogHandle}>Open another</Dialog.Trigger>
<ContainedTriggerDialog
	{...props}
	triggerWrapper={undefined}
	rootProps={{ ...props.rootProps, handle: dialogHandle }}
	omitTrigger
/>
