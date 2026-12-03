import { render, screen, waitFor } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { axe } from './utils/axe.js';
import { describe, expect, it } from 'vitest';
import ComboboxTest from './combobox.test.svelte';

describe('Combobox', () => {
	// TODO(needs-human): Base UI 1.9's Combobox.Label labels Combobox.Trigger only and logs an error when
	// Combobox.Input is the form control, which this fixture does, so the console guard fails the test.
	// 1.9 also unmounts Combobox.Clear while there is nothing to clear (no data-hidden), and
	// Combobox.Item has no `label` prop, so the input shows the raw value `banana`.
	// tests/base-ui/combobox covers the 1.9 behaviour. This test encodes base-ui-svelte behaviour,
	// so it needs rewriting or removing by a person.
	// oxlint-disable-next-line vitest/no-disabled-tests
	it.skip('filters items by typing and selects an item', async () => {
		const user = userEvent.setup();
		render(ComboboxTest);

		const input = screen.getByTestId('input');
		expect(input).toHaveAttribute('role', 'combobox');
		expect(input).toHaveAttribute('aria-autocomplete', 'list');
		expect(input).toHaveAttribute('aria-expanded', 'false');
		expect(screen.getByTestId('label')).toHaveTextContent('Fruit');
		expect(screen.getByTestId('clear')).toHaveAttribute('data-hidden');

		await user.click(input);
		expect(screen.getByTestId('popup')).toBeInTheDocument();
		expect(screen.getByTestId('list')).toHaveAttribute('role', 'listbox');
		expect(screen.getByTestId('group')).toHaveAttribute('role', 'group');
		expect(screen.getByTestId('group-label')).toHaveTextContent('Citrus');
		expect(input).toHaveAttribute('aria-expanded', 'true');
		expect(screen.getByTestId('item-apple')).toBeVisible();
		expect(screen.getByTestId('item-banana')).toBeVisible();

		await user.type(input, 'ban');
		await waitFor(() => {
			expect(screen.getByTestId('item-banana')).toBeVisible();
			expect(screen.getByTestId('item-apple')).not.toBeVisible();
			expect(screen.getByTestId('item-cherry')).not.toBeVisible();
		});
		expect(screen.getByTestId('clear')).not.toHaveAttribute('data-hidden');

		await user.click(screen.getByTestId('item-banana'));
		await waitFor(() => {
			expect(screen.queryByTestId('popup')).toBeNull();
		});
		expect(input).toHaveValue('Banana');
	});

	// TODO(needs-human): Base UI 1.9's Combobox.Label labels Combobox.Trigger only and logs an error when
	// Combobox.Input is the form control, which this fixture does, so the console guard fails the test.
	// 1.9 Combobox.Item has no `label` prop (labels come from Root `items` or itemToStringLabel), so
	// the input shows `banana`, and Clear unmounts instead of setting data-hidden.
	// tests/base-ui/combobox covers the 1.9 behaviour. This test encodes base-ui-svelte behaviour,
	// so it needs rewriting or removing by a person.
	// oxlint-disable-next-line vitest/no-disabled-tests
	it.skip('clears value and input via Clear', async () => {
		const user = userEvent.setup();
		render(ComboboxTest);

		const input = screen.getByTestId('input');
		await user.click(input);
		await user.type(input, 'ban');
		await user.click(screen.getByTestId('item-banana'));
		expect(input).toHaveValue('Banana');

		await user.click(screen.getByTestId('clear'));
		expect(input).toHaveValue('');
		expect(screen.getByTestId('clear')).toHaveAttribute('data-hidden');

		await user.click(input);
		await user.type(input, 'ap');
		await waitFor(() => {
			expect(screen.getByTestId('item-apple')).toBeVisible();
			expect(screen.getByTestId('item-banana')).not.toBeVisible();
		});
	});

	// TODO(needs-human): Base UI 1.9's Combobox.Label labels Combobox.Trigger only and logs an error when
	// Combobox.Input is the form control, which this fixture does, so the console guard fails the test.
	// 1.9 Combobox.Item has no `label` prop, so the input shows the raw value `banana`.
	// tests/base-ui/combobox covers the 1.9 behaviour. This test encodes base-ui-svelte behaviour,
	// so it needs rewriting or removing by a person.
	// oxlint-disable-next-line vitest/no-disabled-tests
	it.skip('navigates and selects with keyboard', async () => {
		const user = userEvent.setup();
		render(ComboboxTest);

		const input = screen.getByTestId('input');
		await user.click(input);
		await waitFor(() => {
			expect(screen.getByTestId('popup')).toBeInTheDocument();
		});

		await user.keyboard('{ArrowDown}');
		await waitFor(() => {
			expect(screen.getByTestId('item-apple')).toHaveAttribute('data-highlighted');
		});

		await user.keyboard('{ArrowDown}');
		expect(screen.getByTestId('item-banana')).toHaveAttribute('data-highlighted');

		await user.keyboard('{Enter}');
		await waitFor(() => {
			expect(screen.queryByTestId('popup')).toBeNull();
		});
		expect(input).toHaveValue('Banana');
	});

	// TODO(needs-human): Base UI 1.9's Combobox.Label labels Combobox.Trigger only and logs an error when
	// Combobox.Input is the form control, which this fixture does, so the console guard fails the test.
	// tests/base-ui/combobox covers the 1.9 behaviour. This test encodes base-ui-svelte behaviour,
	// so it needs rewriting or removing by a person.
	// oxlint-disable-next-line vitest/no-disabled-tests
	it.skip('closes on Escape', async () => {
		const user = userEvent.setup();
		render(ComboboxTest);

		await user.click(screen.getByTestId('input'));
		expect(screen.getByTestId('popup')).toBeInTheDocument();

		await user.keyboard('{Escape}');
		await waitFor(() => {
			expect(screen.queryByTestId('popup')).toBeNull();
		});
	});

	// TODO(needs-human): Base UI 1.9's Combobox.Label labels Combobox.Trigger only and logs an error when
	// Combobox.Input is the form control, which this fixture does, so the console guard fails the test.
	// For the same reason the input has no accessible name in this fixture.
	// tests/base-ui/combobox covers the 1.9 behaviour. This test encodes base-ui-svelte behaviour,
	// so it needs rewriting or removing by a person.
	// oxlint-disable-next-line vitest/no-disabled-tests
	it.skip('has no axe violations when open', async () => {
		const user = userEvent.setup();
		const { container } = render(ComboboxTest);
		await user.click(screen.getByTestId('input'));
		expect(await axe(container)).toHaveNoViolations();
	});

	// TODO(needs-human): Base UI 1.9's Combobox.Label labels Combobox.Trigger only and logs an error when
	// Combobox.Input is the form control, which this fixture does, so the console guard fails the test.
	// tests/base-ui/combobox covers the 1.9 behaviour. This test encodes base-ui-svelte behaviour,
	// so it needs rewriting or removing by a person.
	// oxlint-disable-next-line vitest/no-disabled-tests
	it.skip('submits the selected value while the popup is closed', async () => {
		const user = userEvent.setup();
		render(ComboboxTest, { props: { name: 'fruit', defaultValue: 'apple' } });

		expect(screen.queryByTestId('popup')).toBeNull();
		const form = screen.getByTestId('form') as HTMLFormElement;
		expect(new FormData(form).get('fruit')).toBe('apple');

		await user.click(screen.getByTestId('input'));
		await user.click(screen.getByTestId('item-banana'));
		await waitFor(() => {
			expect(screen.queryByTestId('popup')).toBeNull();
		});
		expect(new FormData(form).get('fruit')).toBe('banana');
	});
});
