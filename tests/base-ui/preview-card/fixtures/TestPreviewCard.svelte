<!--
	Ported from the ContainedTriggerPreviewCard, DetachedTriggerPreviewCard and
	MultipleDetachedTriggersPreviewCard fixtures in mui/base-ui
	packages/react/src/preview-card/root/PreviewCardRoot.test.tsx @ v1.9.0, selected by `kind`.
	`children` in the prop bags is a string or a snippet, rendered through Content.
-->
<script lang="ts">
	import { PreviewCard } from '../../../../src/index.js';
	import Content from '../../dialog/fixtures/Content.svelte';

	type Bag = Record<string, any>;

	let {
		kind = 'contained',
		rootProps = {},
		triggerProps = {},
		portalProps = {},
		positionerProps = {},
		popupProps = {},
	}: {
		kind?: 'contained' | 'detached' | 'multiple-detached';
		rootProps?: Bag;
		triggerProps?: Bag;
		portalProps?: Bag;
		positionerProps?: Bag;
		popupProps?: Bag;
	} = $props();

	// svelte-ignore state_referenced_locally
	const handle = kind === 'contained' ? undefined : PreviewCard.createHandle();

	const { children: triggerChildren, ...restTriggerProps } = $derived(triggerProps);
	const { children: popupChildren, ...restPopupProps } = $derived(popupProps);
	const { children: portalChildren, ...restPortalProps } = $derived(portalProps);
</script>

{#snippet trigger()}
	<PreviewCard.Trigger href="#" data-testid="trigger" {...restTriggerProps} {handle}>
		{#if triggerChildren}<Content of={triggerChildren} />{:else}Link{/if}
	</PreviewCard.Trigger>
{/snippet}

{#snippet portal()}
	<PreviewCard.Portal {...restPortalProps}>
		<Content of={portalChildren} />
		<PreviewCard.Positioner data-testid="positioner" {...positionerProps}>
			<PreviewCard.Popup data-testid="popup" {...restPopupProps}>
				{#if popupChildren}<Content of={popupChildren} />{:else}Content{/if}
			</PreviewCard.Popup>
		</PreviewCard.Positioner>
	</PreviewCard.Portal>
{/snippet}

{#if kind === 'contained'}
	<PreviewCard.Root {...rootProps}>
		{@render trigger()}
		{@render portal()}
	</PreviewCard.Root>
{:else}
	{@render trigger()}
	{#if kind === 'multiple-detached'}
		<PreviewCard.Trigger href="#" data-testid="trigger-2" {handle}>Another link</PreviewCard.Trigger
		>
	{/if}
	<PreviewCard.Root {...rootProps} {handle}>
		{@render portal()}
	</PreviewCard.Root>
{/if}
