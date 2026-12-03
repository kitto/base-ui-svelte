<!--
	Base UI's `TestNumberField` in useNumberFieldStepperButton.test.tsx: a root with `defaultValue={0}`
	unless the test passes its own (`undefined` included), the stepper under test and an input.
-->
<script lang="ts">
	import type { Component } from 'svelte';
	import { NumberField } from '../../../../src/index.js';
	import type { NumberFieldRootProps } from '../../../../src/index.js';

	let {
		Stepper,
		...props
	}: NumberFieldRootProps & { Stepper: Component<Record<string, unknown>> } = $props();

	const rootProps = $derived('defaultValue' in props ? props : { defaultValue: 0, ...props });
</script>

<NumberField.Root {...rootProps}>
	<Stepper />
	<NumberField.Input />
</NumberField.Root>
