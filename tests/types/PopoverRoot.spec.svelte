<!--
	Ported from mui/base-ui packages/react/src/popover/root/PopoverRoot.spec.tsx @ v1.9.0 (the cases
	that type-check). Checked by `pnpm check`; never rendered. The `@ts-expect-error` case is in
	PopoverRoot.spec.ts, since markup has no expect-error directive.
-->
<script lang="ts">
	import { Popover } from '../../src/index.js';
	import { expectType } from './expectType.js';

	const numberPayloadHandle = Popover.createHandle<number>();
</script>

<!-- rootWithDirectChildren -->
<Popover.Root handle={numberPayloadHandle}>
	<Popover.Portal />
</Popover.Root>

<!-- rootWithFunctionChildren -->
<Popover.Root handle={numberPayloadHandle}>
	{#snippet children({ payload })}
		{expectType<number | undefined, typeof payload>(payload)}
	{/snippet}
</Popover.Root>

<!-- triggerWithPayload, triggerWithoutPayload -->
<Popover.Trigger handle={numberPayloadHandle} payload={42} />
<Popover.Trigger handle={numberPayloadHandle} />
