<!--
	Ported from the DetachedTriggerPopover fixture in mui/base-ui
	packages/react/src/popover/root/PopoverRoot.test.tsx @ v1.9.0.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { Popover } from '../../../../src/index.js';
	import Content from '../../dialog/fixtures/Content.svelte';
	import ContainedTriggerPopover from './ContainedTriggerPopover.svelte';

	let props: {
		rootProps?: Record<string, any>;
		triggerProps?: Record<string, any>;
		portalProps?: Record<string, any>;
		positionerProps?: Record<string, any>;
		popupProps?: Record<string, any>;
		triggerPlacement?: 'before-content' | 'after-content';
		afterTrigger?: Snippet | undefined;
	} = $props();

	const popoverHandle = Popover.createHandle();
	const { children: triggerChildren, ...restTriggerProps } = $derived(props.triggerProps ?? {});
	const placement = $derived(props.triggerPlacement ?? 'before-content');
</script>

{#snippet trigger()}
	<Popover.Trigger data-testid="trigger" handle={popoverHandle} {...restTriggerProps}>
		{#if triggerChildren}<Content of={triggerChildren} />{:else}Toggle{/if}
	</Popover.Trigger>
	{@render props.afterTrigger?.()}
{/snippet}

{#if placement === 'before-content'}{@render trigger()}{/if}
<ContainedTriggerPopover
	rootProps={{ ...props.rootProps, handle: popoverHandle }}
	portalProps={props.portalProps}
	positionerProps={props.positionerProps}
	popupProps={props.popupProps}
	includeTrigger={false}
/>
{#if placement === 'after-content'}{@render trigger()}{/if}
