<!--
	Ported from the ContainedTriggerPopover fixture in mui/base-ui
	packages/react/src/popover/root/PopoverRoot.test.tsx @ v1.9.0.
	`children` in the prop bags is a string or a snippet, rendered through Content.
	`afterTrigger` is a snippet rendered right after the trigger.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { Popover } from '../../../../src/index.js';
	import Content from '../../dialog/fixtures/Content.svelte';

	type Bag = Record<string, any>;

	let {
		rootProps = {},
		triggerProps = {},
		portalProps = {},
		positionerProps = {},
		popupProps = {},
		triggerPlacement = 'before-content',
		afterTrigger,
		includeTrigger = true,
	}: {
		rootProps?: Bag;
		triggerProps?: Bag;
		portalProps?: Bag;
		positionerProps?: Bag;
		popupProps?: Bag;
		triggerPlacement?: 'before-content' | 'after-content';
		afterTrigger?: Snippet | undefined;
		includeTrigger?: boolean;
	} = $props();

	const { children: triggerChildren, ...restTriggerProps } = $derived(triggerProps);
	const { children: popupChildren, ...restPopupProps } = $derived(popupProps);
	const { children: portalChildren, ...restPortalProps } = $derived(portalProps);
</script>

{#snippet portal()}
	<Popover.Portal {...restPortalProps}>
		<Content of={portalChildren} />
		<Popover.Positioner data-testid="positioner" {...positionerProps}>
			<Popover.Popup data-testid="popover-popup" {...restPopupProps}>
				{#if popupChildren}<Content of={popupChildren} />{:else}Content{/if}
			</Popover.Popup>
		</Popover.Positioner>
	</Popover.Portal>
{/snippet}

{#snippet trigger()}
	{#if includeTrigger}
		<Popover.Trigger data-testid="trigger" {...restTriggerProps}>
			{#if triggerChildren}<Content of={triggerChildren} />{:else}Toggle{/if}
		</Popover.Trigger>
	{/if}
	{@render afterTrigger?.()}
{/snippet}

<Popover.Root {...rootProps}>
	{#if triggerPlacement === 'before-content'}
		{@render trigger()}
		{@render portal()}
	{:else}
		{@render portal()}
		{@render trigger()}
	{/if}
</Popover.Root>
