<!--
	Ported from mui/base-ui packages/react/src/accordion/root/AccordionRoot.spec.tsx @ v1.9.0 (the
	cases without an explicit generic). Checked by `pnpm check`; never rendered. Markup cannot pass a
	generic, so the `<Accordion.Root<T>>` cases are in AccordionRoot.spec.ts.
-->
<script lang="ts">
	/* eslint-disable @typescript-eslint/no-explicit-any */
	import { Accordion } from '../../src/index.js';
	import type { AccordionRootProps } from '../../src/index.js';
	import { expectType } from './expectType.js';

	const stringValues = ['a'];

	type AccordionDefaultChangeHandler = NonNullable<AccordionRootProps['onValueChange']>;

	const handleDefaultValueChange: AccordionDefaultChangeHandler = (value) => {
		expectType<any[], typeof value>(value);
	};
</script>

<Accordion.Root
	value={stringValues}
	onValueChange={(value) => {
		expectType<string[], typeof value>(value);
	}}
/>

<Accordion.Root
	defaultValue={[1]}
	onValueChange={(value) => {
		expectType<number[], typeof value>(value);
	}}
/>

<Accordion.Root
	onValueChange={(value) => {
		// Backward-compatible default: no explicit generic keeps permissive `any[]`.
		expectType<any[], typeof value>(value);
	}}
/>

<Accordion.Root onValueChange={handleDefaultValueChange} />
