// Ported from mui/base-ui packages/react/src/internals/labelable-provider/useLabel.test.tsx @ v1.9.0
import { describe, expect, it } from 'vitest';
import { act, createRenderer, screen, svelte, within } from '../../../utils/index.js';

describe('useLabel', () => {
	const { render } = createRenderer();

	describe.each(['Select.Label', 'Combobox.Label', 'Field.Label'])('%s', (labelType) => {
		// Svelte: one template branches on `labelType` where Base UI's `TestControl` returns JSX.
		const TestControl = svelte`
			<script lang="ts">
				let { labelType } = $props();
			</script>
			{#if labelType === 'Combobox.Label'}
				<Field.Root name="country">
					<Combobox.Root>
						<Combobox.Label>Country</Combobox.Label>
						<Combobox.Trigger id="country">Choose a country</Combobox.Trigger>
						<Combobox.Portal>
							<Combobox.Positioner>
								<Combobox.Popup>
									<Combobox.Input aria-label="Search countries" />
									<Combobox.List>
										<Combobox.Item value="fr">France</Combobox.Item>
									</Combobox.List>
								</Combobox.Popup>
							</Combobox.Positioner>
						</Combobox.Portal>
					</Combobox.Root>
				</Field.Root>
			{:else}
				<Field.Root name="country">
					{#if labelType === 'Field.Label'}
						<Field.Label nativeLabel={false} render="div">Country</Field.Label>
					{/if}
					<Select.Root>
						{#if labelType === 'Select.Label'}
							<Select.Label>Country</Select.Label>
						{/if}
						<Select.Trigger id="country">Choose a country</Select.Trigger>
						<Select.Portal>
							<Select.Positioner>
								<Select.Popup>
									<Select.List>
										<Select.Item value="fr">
											<Select.ItemText>France</Select.ItemText>
										</Select.Item>
									</Select.List>
								</Select.Popup>
							</Select.Positioner>
						</Select.Portal>
					</Select.Root>
				</Field.Root>
			{/if}
		`;

		it('focuses the trigger without opening the popup in the document', async () => {
			const { user } = await render(TestControl, { props: { labelType } });
			const trigger = screen.getByRole('combobox', { name: 'Country' });

			await user.click(screen.getByText('Country'));

			expect(trigger).toHaveFocus();
			expect(trigger).toHaveAttribute('aria-expanded', 'false');
		});

		it.each([false, true])(
			'focuses the trigger in its shadow root without opening the popup (outer matching ID: %s)',
			async (outerMatchingId) => {
				const host = document.createElement('div');
				const shadowRoot = host.attachShadow({ mode: 'open' });
				const container = document.createElement('div');
				shadowRoot.appendChild(container);
				document.body.appendChild(host);

				// Svelte: Base UI renders this input next to a React portal into the shadow root. The
				// light-DOM input is created directly, and the control renders into the shadow root.
				const outerInput = document.createElement('input');
				outerInput.id = 'country';
				outerInput.setAttribute('aria-label', 'Unrelated control');
				if (outerMatchingId) {
					document.body.appendChild(outerInput);
				}

				try {
					const { user, unmount } = await render(TestControl, {
						props: { labelType },
						container,
					});

					try {
						const trigger = within(container).getByRole('combobox', { name: 'Country' });

						await user.click(within(container).getByText('Country'));

						expect(shadowRoot.activeElement).toBe(trigger);
						expect(document.activeElement).toBe(host);
						expect(trigger).toHaveAttribute('aria-expanded', 'false');
					} finally {
						unmount();
					}
				} finally {
					outerInput.remove();
					host.remove();
				}
			},
		);
	});

	it('preserves native label activation inside a shadow root', async () => {
		const host = document.createElement('div');
		const shadowRoot = host.attachShadow({ mode: 'open' });
		const container = document.createElement('div');
		shadowRoot.appendChild(container);
		document.body.appendChild(host);

		try {
			const { user, unmount } = await render(
				svelte`
					<Field.Root>
						<Field.Label>Name</Field.Label>
						<Field.Control />
					</Field.Root>
				`,
				{ container },
			);

			try {
				const control = within(container).getByRole('textbox', { name: 'Name' });

				await user.click(within(container).getByText('Name'));

				expect(shadowRoot.activeElement).toBe(control);
			} finally {
				unmount();
			}
		} finally {
			host.remove();
		}
	});

	// Svelte: `ReactDOM.createPortal(child, container)` is an attachment that moves a wrapper
	// element holding the child into `container`.
	it('focuses a control in the light DOM from a label in a shadow root', async () => {
		const host = document.createElement('div');
		const shadowRoot = host.attachShadow({ mode: 'open' });
		const container = document.createElement('div');
		shadowRoot.appendChild(container);
		document.body.appendChild(host);

		try {
			const { user, unmount } = await render(
				svelte`
					<script lang="ts">
						let { container } = $props();
						const portal = (target: Element) => (node: Element) => {
							target.appendChild(node);
							return () => node.remove();
						};
					</script>
					<Combobox.Root>
						<div {@attach portal(container)}><Combobox.Label>Country</Combobox.Label></div>
						<Combobox.Trigger id="country">Choose a country</Combobox.Trigger>
					</Combobox.Root>
				`,
				{ props: { container } },
			);

			try {
				await user.click(within(container).getByText('Country'));

				expect(screen.getByRole('combobox')).toHaveFocus();
			} finally {
				unmount();
			}
		} finally {
			host.remove();
		}
	});

	it('focuses a control in an ancestor shadow root from a label in a nested shadow root', async () => {
		const outerHost = document.createElement('div');
		const outerShadowRoot = outerHost.attachShadow({ mode: 'open' });
		const outerContainer = document.createElement('div');
		const innerHost = document.createElement('div');
		const innerContainer = document.createElement('div');
		innerHost.attachShadow({ mode: 'open' }).appendChild(innerContainer);
		outerShadowRoot.append(outerContainer, innerHost);
		document.body.appendChild(outerHost);

		try {
			const { user, unmount } = await render(
				svelte`
					<script lang="ts">
						let { innerContainer, outerContainer } = $props();
						const portal = (target: Element) => (node: Element) => {
							target.appendChild(node);
							return () => node.remove();
						};
					</script>
					<Combobox.Root>
						<div {@attach portal(innerContainer)}><Combobox.Label>Country</Combobox.Label></div>
						<div {@attach portal(outerContainer)}>
							<Combobox.Trigger id="country">Choose a country</Combobox.Trigger>
						</div>
					</Combobox.Root>
				`,
				{ props: { innerContainer, outerContainer } },
			);

			try {
				await user.click(within(innerContainer).getByText('Country'));

				expect(outerShadowRoot.activeElement).toBe(within(outerContainer).getByRole('combobox'));
			} finally {
				unmount();
			}
		} finally {
			outerHost.remove();
		}
	});

	it('does not throw when a label is clicked in a detached React root', async () => {
		const container = document.createElement('div');

		const { unmount } = await render(
			svelte`
				<Field.Root>
					<Field.Label nativeLabel={false} render="div">Country</Field.Label>
					<Select.Root>
						<Select.Trigger id="country">Choose a country</Select.Trigger>
					</Select.Root>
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
				within(container).getByText('Country').click();
			});

			expect(errors).toHaveLength(0);
		} finally {
			window.removeEventListener('error', handleError);
			unmount();
		}
	});

	it('does not focus the control when a composed click originates inside a nested button', async () => {
		await render(svelte`
			<script lang="ts">
				import { useLabel } from '../../../../src/base/react/internals/labelable-provider/useLabel.svelte.js';

				const labelProps = useLabel(() => ({ fallbackControlId: 'control' }));

				function hostRef(host: HTMLSpanElement) {
					if (!host.shadowRoot) {
						const target = document.createElement('span');
						target.dataset.testid = 'shadow-target';
						host.attachShadow({ mode: 'open' }).appendChild(target);
					}
				}
			</script>
			<div {...labelProps()}>
				Label
				<button type="button">
					Action
					<span {@attach hostRef}></span>
				</button>
			</div>
			<input id="control" />
		`);

		const button = screen.getByRole('button');
		const target = button.querySelector('span')?.shadowRoot?.querySelector('span');
		const control = screen.getByRole('textbox');

		expect(target).not.toBeNull();

		await act(async () => {
			target?.dispatchEvent(new MouseEvent('click', { bubbles: true, composed: true }));
		});

		expect(control).not.toHaveFocus();
	});
});
