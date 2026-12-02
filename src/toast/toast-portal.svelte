<!-- Ported from mui/base-ui packages/react/src/toast/portal/ToastPortal.tsx @ v1.9.0 -->
<script lang="ts">
	import FloatingPortalLite from '../base/react/utils/FloatingPortalLite.svelte';
	import type { ToastPortalProps } from './types.js';

	let { ref = $bindable(null), ...props }: ToastPortalProps = $props();
</script>

<FloatingPortalLite bind:ref {...props} />
