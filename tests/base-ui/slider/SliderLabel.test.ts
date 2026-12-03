// Ported from mui/base-ui packages/react/src/slider/label/SliderLabel.test.tsx @ v1.9.0
import { describe, it, expect } from 'vitest';
import { Slider } from '../../../src/index.js';
import {
	createRenderer,
	describeConformance,
	screen,
	act,
	svelte,
	within,
} from '../../utils/index.js';

describe('<Slider.Label />', () => {
	const { render } = createRenderer();

	describeConformance(Slider.Label, () => ({
		refInstanceof: window.HTMLDivElement,
		render,
		wrapper: svelte`
			<script lang="ts">
				let { Part, partProps, ref = $bindable() } = $props();
			</script>
			<Slider.Root defaultValue={50}>
				<Part {...partProps} bind:ref />
				<Slider.Control>
					<Slider.Thumb />
				</Slider.Control>
			</Slider.Root>
		`,
	}));

	it('focuses the registered thumb when composed within a Field', async () => {
		const { user } = await render(
			svelte`
					<Field.Root>
						<Slider.Root defaultValue={50}>
							<Slider.Label data-testid="label">Volume</Slider.Label>
							<Slider.Control>
								<input aria-label="Unrelated range" type="range" />
								<Slider.Thumb />
							</Slider.Control>
						</Slider.Root>
					</Field.Root>
			`,
		);

		await user.click(screen.getByTestId('label'));

		expect(screen.getByRole('slider', { name: 'Volume' })).toHaveFocus();
		expect(screen.getByRole('slider', { name: 'Unrelated range' })).not.toHaveFocus();
	});

	it('focuses the thumb in its shadow root when the outer document has a matching ID', async () => {
		const host = document.createElement('div');
		const shadowRoot = host.attachShadow({ mode: 'open' });
		const container = document.createElement('div');
		shadowRoot.appendChild(container);
		document.body.appendChild(host);

		try {
			const { user, unmount } = await render(
				svelte`
						<script lang="ts">
							import TestPortal from '../../utils/TestPortal.svelte';
							let { container } = $props();
						</script>
						<input aria-label="Unrelated control" />
						<TestPortal {container}>
							<Field.Root>
								<Slider.Root defaultValue={50}>
									<Slider.Label>Volume</Slider.Label>
									<Slider.Control>
										<Slider.Thumb />
									</Slider.Control>
								</Slider.Root>
							</Field.Root>
						</TestPortal>
				`,
				{ props: { container } },
			);

			try {
				const thumb = within(container).getByRole('slider', { name: 'Volume' });
				const unrelatedControl = screen.getByRole('textbox', {
					name: 'Unrelated control',
				});
				expect(thumb.id).not.toBe('');
				unrelatedControl.id = thumb.id;

				await user.click(within(container).getByText('Volume'));

				expect(shadowRoot.activeElement).toBe(thumb);
				expect(unrelatedControl).not.toHaveFocus();
			} finally {
				unmount();
			}
		} finally {
			host.remove();
		}
	});

	it('focuses a thumb in the light DOM from a label in a shadow root', async () => {
		const host = document.createElement('div');
		const shadowRoot = host.attachShadow({ mode: 'open' });
		const container = document.createElement('div');
		shadowRoot.appendChild(container);
		document.body.appendChild(host);

		try {
			const { user, unmount } = await render(
				svelte`
						<script lang="ts">
							import TestPortal from '../../utils/TestPortal.svelte';
							let { container } = $props();
						</script>
						<Field.Root>
							<Slider.Root defaultValue={50}>
								<TestPortal {container}><Slider.Label>Volume</Slider.Label></TestPortal>
								<Slider.Control>
									<input aria-label="Unrelated range" type="range" />
									<Slider.Thumb />
								</Slider.Control>
							</Slider.Root>
						</Field.Root>
				`,
				{ props: { container } },
			);

			try {
				await user.click(within(container).getByText('Volume'));

				expect(screen.getAllByRole('slider')[1]).toHaveFocus();
			} finally {
				unmount();
			}
		} finally {
			host.remove();
		}
	});

	it('does not throw when the label is clicked in a detached React root', async () => {
		const container = document.createElement('div');

		const { unmount } = await render(
			svelte`
					<Field.Root>
						<Slider.Root defaultValue={50}>
							<Slider.Label>Volume</Slider.Label>
							<Slider.Control>
								<Slider.Thumb />
							</Slider.Control>
						</Slider.Root>
					</Field.Root>
			`,
			{ container },
		);

		const errors: ErrorEvent[] = [];
		function handleError(event: ErrorEvent) {
			event.preventDefault();
			errors.push(event);
		}
		window.addEventListener('error', handleError);

		try {
			await act(async () => {
				within(container).getByText('Volume').click();
			});

			expect(errors).toHaveLength(0);
		} finally {
			window.removeEventListener('error', handleError);
			unmount();
		}
	});

	it('does nothing when a Field slider has no thumb to focus', async () => {
		const { user } = await render(
			svelte`
					<Field.Root>
						<Slider.Root defaultValue={50}>
							<Slider.Label data-testid="label">Volume</Slider.Label>
							<Slider.Control />
						</Slider.Root>
					</Field.Root>
			`,
		);

		await user.click(screen.getByTestId('label'));

		expect(document.body).toHaveFocus();
	});
});
