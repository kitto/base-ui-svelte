<!--
	Ported from the ContainedTriggerDialog fixture in mui/base-ui
	packages/react/src/dialog/root/DialogRoot.test.tsx @ v1.9.0.
	`children` in the prop bags is a string or a snippet, rendered through Content.
	`triggerWrapper` is a snippet that receives the trigger snippet and renders it where it wants,
	passing extra props when it composes it (a Menu.Item `render` snippet, for one).
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { Dialog } from '../../../../src/index.js';
	import Content from './Content.svelte';

	type Bag = Record<string, any>;

	let {
		rootProps = {},
		triggerProps = {},
		portalProps = {},
		popupProps = {},
		omitTrigger = false,
		includeBackdrop = false,
		triggerWrapper,
	}: {
		rootProps?: Bag;
		triggerProps?: Bag;
		portalProps?: Bag;
		popupProps?: Bag;
		omitTrigger?: boolean;
		includeBackdrop?: boolean;
		triggerWrapper?: Snippet<[trigger: Snippet<[Record<string, any>?]>]> | undefined;
	} = $props();

	const { children: triggerChildren, ...restTriggerProps } = $derived(triggerProps);
	const { children: popupChildren, ...restPopupProps } = $derived(popupProps);
	const { children: portalChildren, ...restPortalProps } = $derived(portalProps);
</script>

{#snippet trigger(wrapperProps: Record<string, any> = {})}
	<Dialog.Trigger data-testid="trigger" {...restTriggerProps} {...wrapperProps}>
		{#if triggerChildren}<Content of={triggerChildren} />{:else}Open{/if}
	</Dialog.Trigger>
{/snippet}

<Dialog.Root {...rootProps}>
	{#if !omitTrigger}
		{#if triggerWrapper}{@render triggerWrapper(trigger)}{:else}{@render trigger()}{/if}
	{/if}
	<Dialog.Portal {...restPortalProps}>
		{#if portalChildren}
			<Content of={portalChildren} />
		{:else}
			{#if includeBackdrop}
				<Dialog.Backdrop
					data-testid="backdrop"
					style={{ position: 'fixed', zIndex: 10, inset: 0 }}
				/>
			{/if}
			<Dialog.Popup
				data-testid="dialog-popup"
				style={{ position: 'fixed', zIndex: 10 }}
				{...restPopupProps}
			>
				{#if popupChildren}
					<Content of={popupChildren} />
				{:else}
					<p>Dialog content</p>
					<Dialog.Close>Close</Dialog.Close>
				{/if}
			</Dialog.Popup>
		{/if}
	</Dialog.Portal>
</Dialog.Root>
