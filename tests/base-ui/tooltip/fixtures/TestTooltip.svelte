<!--
	`ContainedTriggerTooltip`, `DetachedTriggerTooltip` and `MultipleDetachedTriggersTooltip` from
	Base UI's TooltipRoot.test.tsx, as one component. `mode` picks the trigger placement.
	`triggerProps.children` and `popupProps.children` are text, as in every upstream use.
-->
<script lang="ts">
	import { Tooltip } from '../../../../src/index.js';

	type Props = Record<string, unknown>;

	let {
		mode = 'contained',
		rootProps = {},
		triggerProps = {},
		portalProps = {},
		positionerProps = {},
		popupProps = {},
	}: {
		mode?: 'contained' | 'detached' | 'multiple';
		rootProps?: Props;
		triggerProps?: Props;
		portalProps?: Props;
		positionerProps?: Props;
		popupProps?: Props;
	} = $props();

	const { children: triggerChildren, ...restTriggerProps } = $derived(triggerProps);
	const { children: popupChildren, ...restPopupProps } = $derived(popupProps);

	const triggerContent = $derived(triggerChildren ?? 'Toggle');
	const popupContent = $derived(popupChildren ?? 'Content');

	const tooltipHandle = Tooltip.createHandle();
</script>

{#snippet portal()}
	<Tooltip.Portal {...portalProps}>
		<Tooltip.Positioner data-testid="positioner" {...positionerProps}>
			<Tooltip.Popup data-testid="popup" {...restPopupProps}>
				{popupContent}
			</Tooltip.Popup>
		</Tooltip.Positioner>
	</Tooltip.Portal>
{/snippet}

{#if mode === 'contained'}
	<Tooltip.Root {...rootProps}>
		<Tooltip.Trigger data-testid="trigger" {...restTriggerProps}>
			{triggerContent}
		</Tooltip.Trigger>
		{@render portal()}
	</Tooltip.Root>
{:else}
	<Tooltip.Trigger data-testid="trigger" handle={tooltipHandle} {...restTriggerProps}>
		{triggerContent}
	</Tooltip.Trigger>
	{#if mode === 'multiple'}
		<Tooltip.Trigger data-testid="trigger-2" handle={tooltipHandle}>Toggle another</Tooltip.Trigger>
	{/if}
	<Tooltip.Root handle={tooltipHandle} {...rootProps}>
		{@render portal()}
	</Tooltip.Root>
{/if}
