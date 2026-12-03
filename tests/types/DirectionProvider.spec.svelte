<!--
	Ported from mui/base-ui packages/react/src/direction-provider/DirectionProvider.spec.tsx @ v1.9.0.
	Checked by `pnpm check`; never rendered. The `@ts-expect-error` case is in
	DirectionProvider.spec.ts, since markup cannot carry it.
-->
<script lang="ts">
	import { expectType } from './expectType.js';
	import { DirectionProvider } from '../../src/index.js';
	import type {
		useDirection,
		DirectionProviderProps,
		TextDirection,
	} from '../../src/direction-provider/index.js';

	const direction = null as unknown as ReturnType<typeof useDirection>;

	expectType<TextDirection, typeof direction>(direction);

	const props: DirectionProviderProps = {
		direction: 'rtl',
	};

	expectType<TextDirection | undefined, typeof props.direction>(props.direction);
</script>

<DirectionProvider />
<DirectionProvider direction="ltr" />
<DirectionProvider direction="rtl" />
