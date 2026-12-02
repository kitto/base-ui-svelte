<!--
	Ported from mui/base-ui packages/react/src/preview-card/root/PreviewCardRoot.spec.tsx @ v1.9.0 (the cases
	that type-check). Checked by `pnpm check`; never rendered. The `@ts-expect-error` case is in
	PreviewCardRoot.spec.ts, since markup has no expect-error directive.
-->
<script lang="ts">
	import { PreviewCard } from '../../src/index.js';
	import { expectType } from './expectType.js';

	const numberPayloadHandle = PreviewCard.createHandle<number>();
</script>

<!-- rootWithDirectChildren -->
<PreviewCard.Root handle={numberPayloadHandle}>
	<PreviewCard.Portal />
</PreviewCard.Root>

<!-- rootWithFunctionChildren -->
<PreviewCard.Root handle={numberPayloadHandle}>
	{#snippet children({ payload })}
		{expectType<number | undefined, typeof payload>(payload)}
	{/snippet}
</PreviewCard.Root>

<!-- triggerWithPayload, triggerWithoutPayload -->
<PreviewCard.Trigger handle={numberPayloadHandle} payload={42} />
<PreviewCard.Trigger handle={numberPayloadHandle} />
