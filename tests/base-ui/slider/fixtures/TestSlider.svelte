<!-- Base UI's `TestSlider` test helper from SliderRoot.test.tsx @ v1.9.0. -->
<script lang="ts">
	import { Slider } from '../../../../src/index.js';
	import type { SliderRootProps } from '../../../../src/slider/types.js';

	let props: SliderRootProps = $props();
</script>

<Slider.Root data-testid="root" {...props}>
	<Slider.Value data-testid="value" />
	<Slider.Control data-testid="control">
		<Slider.Track>
			<Slider.Indicator />
			<Slider.Thumb data-testid="thumb" />
		</Slider.Track>
	</Slider.Control>
</Slider.Root>
