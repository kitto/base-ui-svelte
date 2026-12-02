<!--
	The `Test` component of Base UI's popupFocusPropsTests. Renders `Popup` (the suite's
	`createComponent`) between two outside inputs and resolves the focus-prop factories against
	refs to them.
-->
<script lang="ts">
	import type { Component } from 'svelte';

	type FocusTargets = {
		outside: { current: HTMLInputElement | null };
		inside: { current: HTMLInputElement | null };
	};

	let {
		Popup,
		popupProps = {},
		withPopupInputs = false,
	}: {
		Popup: Component<any>;
		popupProps?: { initialFocus?: unknown; finalFocus?: unknown };
		withPopupInputs?: boolean;
	} = $props();

	const targets: FocusTargets = { outside: { current: null }, inside: { current: null } };
	const resolve = (value: unknown) =>
		typeof value === 'function' ? (value as (t: FocusTargets) => unknown)(targets) : value;

	const setOutside = (node: HTMLInputElement) => {
		targets.outside.current = node;
		return () => {
			targets.outside.current = null;
		};
	};
	const setInside = (node: HTMLInputElement) => {
		targets.inside.current = node;
		return () => {
			targets.inside.current = null;
		};
	};
</script>

{#snippet popupInputs()}
	<input data-testid="inside-1" />
	<input data-testid="inside-2" {@attach setInside} />
{/snippet}

<div>
	<input data-testid="outside-before" />
	<Popup
		initialFocus={resolve(popupProps.initialFocus)}
		finalFocus={resolve(popupProps.finalFocus)}
		children={withPopupInputs ? popupInputs : undefined}
	/>
	<input data-testid="outside-target" {@attach setOutside} />
</div>
