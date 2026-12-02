<!--
	Ported from mui/base-ui packages/react/src/dialog/root/DialogRoot.spec.tsx @ v1.9.0 (the cases
	that type-check). Checked by `pnpm check`; never rendered. The `@ts-expect-error` cases are in
	DialogRoot.spec.ts, since markup has no expect-error directive.
-->
<script lang="ts">
	import { Dialog } from '../../src/index.js';
	import { expectType } from './expectType.js';

	const numberPayloadHandle = Dialog.createHandle<number>();
</script>

<!-- rootWithDirectChildren -->
<Dialog.Root handle={numberPayloadHandle}>
	<Dialog.Portal />
</Dialog.Root>

<!-- rootWithFunctionChildren -->
<Dialog.Root handle={numberPayloadHandle}>
	{#snippet children({ payload })}
		{expectType<number | undefined, typeof payload>(payload)}
	{/snippet}
</Dialog.Root>

<!-- triggerWithPayload, triggerWithoutPayload -->
<Dialog.Trigger handle={numberPayloadHandle} payload={42} />
<Dialog.Trigger handle={numberPayloadHandle} />
