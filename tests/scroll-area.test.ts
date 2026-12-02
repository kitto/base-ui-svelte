import { fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import { axe } from './utils/axe.js';
import { describe, expect, it } from 'vitest';
import ScrollAreaTest from './scroll-area.test.svelte';

describe('ScrollArea', () => {
	// TODO(needs-human): asserts `data-slot="scroll-area-thumb"`, a base-ui-svelte attribute that
	// Base UI does not set and no other ported module keeps. Update or drop the assertion.
	// oxlint-disable-next-line vitest/no-disabled-tests
	it.skip('renders viewport, scrollbar, thumb, and corner', () => {
		render(ScrollAreaTest);

		expect(screen.getByTestId('root')).toBeInTheDocument();
		expect(screen.getByTestId('viewport')).toBeInTheDocument();
		expect(screen.getByTestId('content')).toHaveTextContent('Long content for scrolling');
		expect(screen.getByTestId('scrollbar')).toHaveAttribute('data-orientation', 'vertical');
		expect(screen.getByTestId('thumb')).toHaveAttribute('data-slot', 'scroll-area-thumb');
		expect(screen.getByTestId('scrollbar-x')).toHaveAttribute('data-orientation', 'horizontal');
		expect(screen.getByTestId('thumb-x')).toHaveAttribute('data-orientation', 'horizontal');
		expect(screen.getByTestId('corner')).toBeInTheDocument();
	});

	// TODO(needs-human): scrolls without a prior pointer or wheel interaction, which Base UI 1.9
	// treats as a programmatic scroll and leaves without `data-scrolling` (see
	// ScrollAreaViewport.test.ts "ignores data-scrolling during programmatic scroll").
	// oxlint-disable-next-line vitest/no-disabled-tests
	it.skip('sets data-scrolling while the viewport scrolls', async () => {
		render(ScrollAreaTest);

		const root = screen.getByTestId('root');
		const viewport = screen.getByTestId('viewport');

		await fireEvent.scroll(viewport, { target: { scrollTop: 40 } });

		await waitFor(() => {
			expect(root).toHaveAttribute('data-scrolling');
			expect(viewport).toHaveAttribute('data-scrolling');
		});
	});

	it('has no axe violations', async () => {
		const { container } = render(ScrollAreaTest);
		expect(await axe(container)).toHaveNoViolations();
	});
});
