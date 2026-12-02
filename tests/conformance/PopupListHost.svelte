<!--
	Renders the list fixture of `popupListConformanceTests` between two buttons, optionally inside a
	form or a dialog. Base UI's suite builds the same tree in JSX and passes a `wrap` function.
-->
<script lang="ts">
	import type { Component as ComponentType } from 'svelte';
	import { Dialog } from '../../src/index.js';

	let {
		Component,
		componentProps,
		onOutsideClick,
		wrapper = 'none',
		onSubmit,
	}: {
		Component: ComponentType<any>;
		componentProps: Record<string, unknown>;
		onOutsideClick?: ((event: MouseEvent) => void) | undefined;
		wrapper?: 'none' | 'form' | 'dialog';
		onSubmit?: (() => void) | undefined;
	} = $props();
</script>

{#snippet list()}
	<div>
		<button type="button" data-testid="before">Before</button>
		<Component {...componentProps} />
		<button type="button" data-testid="after" onclick={onOutsideClick}>After</button>
	</div>
{/snippet}

{#if wrapper === 'form'}
	<form
		onsubmit={(event) => {
			event.preventDefault();
			onSubmit?.();
		}}
	>
		{@render list()}
		<!-- Without a submit button, a form with more than one field never submits implicitly. -->
		<button type="submit">Submit</button>
	</form>
{:else if wrapper === 'dialog'}
	<Dialog.Root defaultOpen>
		<Dialog.Portal>
			<Dialog.Popup data-testid="dialog">
				{@render list()}
			</Dialog.Popup>
		</Dialog.Portal>
	</Dialog.Root>
{:else}
	{@render list()}
{/if}
