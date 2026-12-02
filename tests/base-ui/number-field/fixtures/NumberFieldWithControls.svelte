<!-- Base UI's local `NumberField` in NumberFieldRoot.test.tsx: a root with every control inside. -->
<script lang="ts">
	import { NumberField } from '../../../../src/index.js';
	import type { NumberFieldRootProps } from '../../../../src/index.js';

	let { ref = $bindable(null), ...props }: NumberFieldRootProps = $props();
</script>

<NumberField.Root {...props} bind:ref>
	<NumberField.Group>
		<NumberField.Input />
		<NumberField.Increment />
		<NumberField.Decrement />
		<NumberField.ScrubArea />
	</NumberField.Group>
</NumberField.Root>
