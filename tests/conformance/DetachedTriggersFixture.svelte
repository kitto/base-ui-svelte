<!--
	The `Fixture` component of Base UI's detachedTriggersConformanceTests
	(packages/react/test/detachedTriggersConformanceTests.tsx @ v1.9.0).
	`parts` holds the suite's Root, Trigger, Portal and optional Positioner, Popup, Viewport and Close.
-->
<script lang="ts" module>
	import type { Component } from 'svelte';

	export interface DetachedTriggersParts {
		Root: Component<any>;
		Trigger: Component<any>;
		Portal: Component<any>;
		Positioner?: Component<any> | undefined;
		Popup: Component<any>;
		Viewport?: Component<any> | undefined;
		Close?: Component<any> | undefined;
	}
</script>

<script lang="ts">
	let {
		parts,
		triggerProps = {},
		mode,
		handle,
		triggerCount = 2,
		rootProps = {},
		rootMounted = true,
		rootFirst = false,
		nesting = 0,
		positionerProps = {},
		withViewport = false,
	}: {
		parts: DetachedTriggersParts;
		triggerProps?: Record<string, unknown>;
		mode: 'contained' | 'detached';
		handle?: unknown;
		triggerCount?: number;
		rootProps?: Record<string, unknown>;
		rootMounted?: boolean;
		/** Renders the detached triggers after the Root. */
		rootFirst?: boolean;
		/** Number of wrapper elements around the triggers. */
		nesting?: number;
		positionerProps?: Record<string, unknown>;
		withViewport?: boolean;
	} = $props();

	const { Root, Trigger, Portal, Positioner, Popup, Viewport, Close } = $derived(parts);
	const detached = $derived(mode === 'detached');
	const numbers = $derived(Array.from({ length: triggerCount }, (_, index) => index + 1));
</script>

{#snippet triggerList()}
	{#each numbers as number (number)}
		<Trigger
			{...triggerProps}
			{...detached ? { handle } : {}}
			id={`trigger-${number}`}
			data-testid={`trigger-${number}`}
			payload={number}
		>
			{`Trigger ${number}`}
		</Trigger>
	{/each}
{/snippet}

{#snippet triggers(level: number)}
	{#if level > 0}
		<div>{@render triggers(level - 1)}</div>
	{:else}
		{@render triggerList()}
	{/if}
{/snippet}

{#snippet content(payload: unknown)}
	<span data-testid="content">{String(payload)}</span>
{/snippet}

{#snippet popup(payload: unknown)}
	<Popup data-testid="popup">
		{#if withViewport && Viewport}
			<Viewport>{@render content(payload)}</Viewport>
		{:else}
			{@render content(payload)}
		{/if}
		{#if Close}<Close>Close popup</Close>{/if}
	</Popup>
{/snippet}

{#snippet root()}
	{#if rootMounted}
		<Root {...detached ? { handle } : {}} {...rootProps}>
			{#snippet children({ payload }: { payload: unknown })}
				{#if !detached}{@render triggers(nesting)}{/if}
				<span data-testid="root-payload">
					{payload === undefined ? 'No payload' : String(payload)}
				</span>
				<Portal>
					{#if Positioner}
						<Positioner data-testid="positioner" {...positionerProps}>
							{@render popup(payload)}
						</Positioner>
					{:else}
						{@render popup(payload)}
					{/if}
				</Portal>
			{/snippet}
		</Root>
	{/if}
{/snippet}

{#if !detached}
	{@render root()}
{:else if rootFirst}
	{@render root()}
	{@render triggers(nesting)}
{:else}
	{@render triggers(nesting)}
	{@render root()}
{/if}
