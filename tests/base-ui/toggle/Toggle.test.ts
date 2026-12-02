// Ported from mui/base-ui packages/react/src/toggle/Toggle.test.tsx @ v1.9.0
import { expect, vi, describe, it } from 'vitest';
import { Toggle } from '../../../src/index.js';
import { act, createRenderer, describeConformance, screen, svelte } from '../../utils/index.js';

describe('<Toggle />', () => {
	const { render } = createRenderer();

	describeConformance(Toggle, () => ({
		refInstanceof: window.HTMLButtonElement,
		testRenderPropWith: 'button',
		button: true,
		render,
	}));

	describe('pressed state', () => {
		it('controlled', async () => {
			await render(svelte`
				<script lang="ts">
					let pressed = $state(false);
				</script>
				<div>
					<input type="checkbox" checked={pressed} onchange={() => (pressed = !pressed)} />
					<Toggle {pressed} />;
				</div>
			`);
			const checkbox = screen.getByRole('checkbox');
			const button = screen.getByRole('button');

			expect(button).toHaveAttribute('aria-pressed', 'false');
			await act(async () => {
				checkbox.click();
			});

			expect(button).toHaveAttribute('aria-pressed', 'true');

			await act(async () => {
				checkbox.click();
			});

			expect(button).toHaveAttribute('aria-pressed', 'false');
		});

		it('uncontrolled', async () => {
			await render(svelte`<Toggle defaultPressed={false} />`);

			const button = screen.getByRole('button');

			expect(button).toHaveAttribute('aria-pressed', 'false');
			await act(async () => {
				button.click();
			});

			expect(button).toHaveAttribute('aria-pressed', 'true');

			await act(async () => {
				button.click();
			});

			expect(button).toHaveAttribute('aria-pressed', 'false');
		});
	});

	describe('prop: onPressedChange', () => {
		it('is called when the pressed state changes', async () => {
			const handlePressed = vi.fn();

			await render(
				svelte`
					<script lang="ts">let { handlePressed } = $props();</script>
					<Toggle defaultPressed={false} onPressedChange={handlePressed} />
				`,
				{ props: { handlePressed } },
			);

			const button = screen.getByRole('button');

			await act(async () => {
				button.click();
			});

			expect(handlePressed.mock.calls.length).toBe(1);
			expect(handlePressed.mock.calls[0]![0]).toBe(true);
		});

		it('does not change the pressed state when the event is canceled', async () => {
			await render(svelte`
				<Toggle
					defaultPressed={false}
					onPressedChange={(_pressed, eventDetails) => {
						eventDetails.cancel();
					}}
				/>
			`);

			const button = screen.getByRole('button');

			await act(async () => {
				button.click();
			});

			expect(button).toHaveAttribute('aria-pressed', 'false');
		});

		it('canceling in a grouped Toggle prevents the group value from changing', async () => {
			const onValueChange = vi.fn();

			await render(
				svelte`
					<script lang="ts">let { onValueChange } = $props();</script>
					<ToggleGroup {onValueChange}>
						<Toggle
							value="one"
							onPressedChange={(_pressed, eventDetails) => {
								eventDetails.cancel();
							}}
						/>
						<Toggle value="two" />
					</ToggleGroup>
				`,
				{ props: { onValueChange } },
			);

			const [button1] = screen.getAllByRole('button');

			await act(async () => {
				button1!.click();
			});

			expect(button1).toHaveAttribute('aria-pressed', 'false');
			expect(onValueChange.mock.calls.length).toBe(0);
		});
	});

	describe('prop: disabled', () => {
		it('disables the component', async () => {
			const handlePressed = vi.fn();
			await render(
				svelte`
					<script lang="ts">let { handlePressed } = $props();</script>
					<Toggle disabled onPressedChange={handlePressed} />
				`,
				{ props: { handlePressed } },
			);

			const button = screen.getByRole('button');

			expect(button).toHaveAttribute('disabled');
			expect(button).toHaveAttribute('data-disabled');
			expect(button).toHaveAttribute('aria-pressed', 'false');

			await act(async () => {
				button.click();
			});

			expect(handlePressed.mock.calls.length).toBe(0);
			expect(button).toHaveAttribute('aria-pressed', 'false');
		});
	});

	describe('prop: render', () => {
		it('should pass composite props', async () => {
			const renderSpy = vi.fn();

			await render(
				svelte`
					<script lang="ts">let { renderSpy } = $props();</script>
					<ToggleGroup defaultValue={['left']}>
						<Toggle value="left">
							{#snippet render({ children, ...props })}
								{renderSpy(props)}
								<button type="button" {...props}>{@render children?.()}</button>
							{/snippet}
						</Toggle>
					</ToggleGroup>
				`,
				{ props: { renderSpy } },
			);

			expect(renderSpy.mock.lastCall?.[0]).toHaveProperty('tabindex', 0);
		});
	});
});
