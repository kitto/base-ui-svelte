<!-- Ported from mui/base-ui packages/react/src/tooltip/provider/TooltipProvider.tsx @ v1.9.0 -->
<script lang="ts">
	import FloatingDelayGroup from '../base/react/floating-ui-react/components/FloatingDelayGroup.component.svelte';
	import { setTooltipProviderContext } from '../base/react/tooltip/provider/TooltipProviderContext.svelte.js';
	import type { TooltipProviderProps } from './types.js';

	let { delay, closeDelay, timeout = 400, children }: TooltipProviderProps = $props();

	const delayValue = $derived({ open: delay, close: closeDelay });

	setTooltipProviderContext(() => delay);
</script>

<FloatingDelayGroup delay={delayValue} timeoutMs={timeout}>
	{@render children?.()}
</FloatingDelayGroup>
