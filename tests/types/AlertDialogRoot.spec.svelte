<!--
	Ported from mui/base-ui packages/react/src/alert-dialog/root/AlertDialogRoot.spec.tsx @ v1.9.0
	(the cases that type-check). Checked by `pnpm check`; never rendered. The `@ts-expect-error`
	cases are in AlertDialogRoot.spec.ts, since markup has no expect-error directive.
-->
<script lang="ts">
	import { AlertDialog } from '../../src/index.js';
	import { expectType } from './expectType.js';

	const numberPayloadHandle = AlertDialog.createHandle<number>();
</script>

<!-- rootWithDirectChildren -->
<AlertDialog.Root handle={numberPayloadHandle}>
	<AlertDialog.Portal />
</AlertDialog.Root>

<!-- rootWithFunctionChildren -->
<AlertDialog.Root handle={numberPayloadHandle}>
	{#snippet children({ payload })}
		{expectType<number | undefined, typeof payload>(payload)}
	{/snippet}
</AlertDialog.Root>

<!-- triggerWithPayload, triggerWithoutPayload -->
<AlertDialog.Trigger handle={numberPayloadHandle} payload={42} />
<AlertDialog.Trigger handle={numberPayloadHandle} />
