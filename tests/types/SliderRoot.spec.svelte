<!--
	Ported from mui/base-ui packages/react/src/slider/root/SliderRoot.spec.tsx @ v1.9.0 (the cases
	without an explicit generic). Checked by `pnpm check`; never rendered. Markup cannot pass a
	generic, so the `<Slider.Root<T>>` cases and the event narrowing are in SliderRoot.spec.ts.
-->
<script lang="ts">
	import { Slider } from '../../src/index.js';
	import { expectType } from './expectType.js';

	const value: number = 25;
	const array = [25];
</script>

<Slider.Root {value} onValueChange={(v) => expectType<number, typeof v>(v)} />
<Slider.Root defaultValue={25} onValueChange={(v) => expectType<number, typeof v>(v)} />

<Slider.Root value={array} onValueChange={(v) => expectType<number[], typeof v>(v)} />
<Slider.Root defaultValue={[25]} onValueChange={(v) => expectType<number[], typeof v>(v)} />

<Slider.Root {value} onValueCommitted={(v) => expectType<number, typeof v>(v)} />
<Slider.Root defaultValue={25} onValueCommitted={(v) => expectType<number, typeof v>(v)} />

<Slider.Root value={array} onValueCommitted={(v) => expectType<number[], typeof v>(v)} />
<Slider.Root defaultValue={[25]} onValueCommitted={(v) => expectType<number[], typeof v>(v)} />
