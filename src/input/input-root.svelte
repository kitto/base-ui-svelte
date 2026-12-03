<!--
	Ported from mui/base-ui packages/react/src/input/Input.tsx @ v1.9.0
-->
<script lang="ts">
	import FieldControl from '../field/field-control.svelte';
	import type { InputProps } from './types.js';

	let { ref = $bindable(null), value = $bindable(), ...props }: InputProps = $props();
</script>

<FieldControl bind:ref bind:value {...props} />
