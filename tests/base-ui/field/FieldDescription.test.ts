// Ported from mui/base-ui packages/react/src/field/description/FieldDescription.test.tsx @ v1.9.0
import { expect, describe, it } from 'vitest';
import { Field } from '../../../src/index.js';
import {
	createRenderer,
	describeConformance,
	isJSDOM,
	screen,
	svelte,
	waitFor,
} from '../../utils/index.js';

describe('<Field.Description />', () => {
	const { render } = createRenderer();

	describeConformance(Field.Description, () => ({
		refInstanceof: window.HTMLParagraphElement,
		render,
		wrapper: svelte`
			<script lang="ts">let { Part, partProps, ref = $bindable() } = $props();</script>
			<Field.Root><Part {...partProps} bind:ref /></Field.Root>
		`,
	}));

	it('should set aria-describedby on the control automatically', async () => {
		await render(svelte`
			<Field.Root>
				<Field.Control />
				<Field.Description>Message</Field.Description>
			</Field.Root>
		`);

		expect(screen.getByRole('textbox')).toHaveAttribute(
			'aria-describedby',
			screen.getByText('Message').id,
		);
	});

	it('should preserve user aria-describedby values on the control', async () => {
		await render(svelte`
			<Field.Root>
				<Field.Control aria-describedby="external-description" />
				<Field.Description>Message</Field.Description>
			</Field.Root>
		`);

		expect(screen.getByRole('textbox').getAttribute('aria-describedby')).toBe(
			`external-description ${screen.getByText('Message').id}`,
		);
	});

	it('does not register an empty description id', async () => {
		await render(svelte`
			<Field.Root>
				<Field.Control aria-describedby="external-description" />
				<Field.Description id="">Message</Field.Description>
			</Field.Root>
		`);

		expect(screen.getByRole('textbox')).toHaveAttribute('aria-describedby', 'external-description');
	});

	it('reflects the disabled state from Field.Item', async () => {
		await render(svelte`
			<Field.Root>
				<Field.Item disabled>
					<Field.Description data-testid="description">Message</Field.Description>
				</Field.Item>
			</Field.Root>
		`);

		expect(screen.getByTestId('description')).toHaveAttribute('data-disabled');
	});

	// Svelte: a keyed swap with an outro mounts the new description before the old one's cleanup
	// runs. jsdom runs no outro, so the swap is never concurrent there.
	it.skipIf(isJSDOM)('keeps a keyed replacement description with the same id', async () => {
		const { user } = await render(svelte`
			<script lang="ts">
				import { fade } from 'svelte/transition';
				let version = $state(0);
			</script>
			<Field.Root>
				<Field.Control />
				{#key version}
					<div out:fade={{ duration: 100 }}>
						<Field.Description id="description-id">Message</Field.Description>
					</div>
				{/key}
			</Field.Root>
			<button type="button" onclick={() => (version += 1)}>Replace</button>
		`);

		expect(screen.getByRole('textbox')).toHaveAttribute('aria-describedby', 'description-id');

		await user.click(screen.getByRole('button', { name: 'Replace' }));
		await waitFor(() => expect(screen.getAllByText('Message')).toHaveLength(1));

		expect(screen.getByRole('textbox')).toHaveAttribute('aria-describedby', 'description-id');
	});
});
