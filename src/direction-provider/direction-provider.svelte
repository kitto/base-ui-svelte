<!-- Ported from mui/base-ui packages/react/src/direction-provider/DirectionProvider.tsx @ v1.9.0 -->
<script lang="ts">
	import { setContext } from 'svelte';
	import { DIRECTION_CONTEXT } from '../internal/context-keys.js';
	import type { DirectionContext, DirectionProviderProps } from './types.js';

	/**
	 * Enables RTL behavior for Base UI components.
	 *
	 * Documentation: [Base UI Direction Provider](https://base-ui.com/react/utils/direction-provider)
	 */
	let { direction = 'ltr', children }: DirectionProviderProps = $props();

	setContext(DIRECTION_CONTEXT, {
		get direction() {
			return direction;
		},
	} satisfies DirectionContext);
</script>

{@render children?.()}
