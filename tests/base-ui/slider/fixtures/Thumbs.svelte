<!-- Base UI's `Thumbs` test helper from SliderRoot.test.tsx @ v1.9.0 ("[data-focused] without a blur event"). -->
<script lang="ts">
	import { Field, Slider } from '../../../../src/index.js';

	let {
		firstMounted = true,
		firstDisabled = false,
		rangeValue = false,
	}: { firstMounted?: boolean; firstDisabled?: boolean; rangeValue?: boolean } = $props();
</script>

<Field.Root data-testid="root">
	<Slider.Root defaultValue={rangeValue ? [20, 40] : 20}>
		<Slider.Control>
			{#if firstMounted}
				<Slider.Thumb disabled={firstDisabled} />
			{/if}
			{#if rangeValue}
				<Slider.Thumb />
			{/if}
		</Slider.Control>
	</Slider.Root>
</Field.Root>
