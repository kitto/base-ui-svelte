<!--
	Ported from mui/base-ui packages/react/src/radio-group/RadioGroup.spec.tsx @ v1.9.0 (the cases
	without an explicit generic). Checked by `pnpm check`; never rendered. Markup cannot pass a
	generic, so the `<RadioGroup<T>>` cases are in RadioGroup.spec.ts.
-->
<script lang="ts">
	import { RadioGroup } from '../../src/index.js';
	import { expectType } from './expectType.js';

	const values = ['a', 'b', 'c'];

	const narrowedValues = ['a', 'b', 'c'] as const;
	type NarrowedValue = (typeof narrowedValues)[number];
	const narrowedIndex: number = 0;
	const narrowedValue = narrowedValues[narrowedIndex];
</script>

<RadioGroup
	value={values[0]}
	onValueChange={(value) => {
		expectType<string, typeof value>(value);
	}}
/>

<RadioGroup
	value={narrowedValue}
	onValueChange={(value) => {
		expectType<NarrowedValue, typeof value>(value);
	}}
/>

<RadioGroup
	defaultValue={narrowedValue}
	onValueChange={(value) => {
		expectType<NarrowedValue, typeof value>(value);
	}}
/>

<RadioGroup
	value={null}
	onValueChange={(value) => {
		expectType<null, typeof value>(value);
	}}
/>

<RadioGroup
	defaultValue={null}
	onValueChange={(value) => {
		expectType<null, typeof value>(value);
	}}
/>
