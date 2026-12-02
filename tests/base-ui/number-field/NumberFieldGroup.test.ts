// Ported from mui/base-ui packages/react/src/number-field/group/NumberFieldGroup.test.tsx @ v1.9.0
// React's `onChange` on a text control is the DOM `input` event, so `fireEvent.change` is `fireEvent.input`.
import { expect, describe, it } from 'vitest';
import { NumberField } from '../../../src/index.js';
import { createRenderer, describeConformance, screen, svelte } from '../../utils/index.js';

describe('<NumberField.Group />', () => {
	const { render } = createRenderer();

	describeConformance(NumberField.Group, () => ({
		refInstanceof: window.HTMLDivElement,
		render,
		wrapper: svelte`
			<script lang="ts">
				let { Part, partProps, ref = $bindable() } = $props();
			</script>
			<NumberField.Root>
				<Part {...partProps} bind:ref />
			</NumberField.Root>
		`,
	}));

	it('has role prop', async () => {
		await render(
			svelte`
					<NumberField.Root>
						<NumberField.Group />
					</NumberField.Root>
			`,
		);
		expect(screen.queryByRole('group')).not.toBe(null);
	});
});
