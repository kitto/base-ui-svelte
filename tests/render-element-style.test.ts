// Ours: inline style that Base UI sets imperatively survives the part's own style updates, as it
// does under React's per-property writes, also after `render` swaps the element.
import { render, screen } from '@testing-library/svelte';
import { tick } from 'svelte';
import { describe, expect, it } from 'vitest';
import RenderStyleSwap from './fixtures/RenderStyleSwap.svelte';

describe('RenderElement style', () => {
	it('keeps an imperative property through a style update', async () => {
		const { rerender } = render(RenderStyleSwap);
		screen.getByTestId('part').style.setProperty('pointer-events', 'none');
		await rerender({ color: 'blue' });
		await tick();
		const part = screen.getByTestId('part');
		expect(part.style.color).toBe('blue');
		expect(part.style.pointerEvents).toBe('none');
	});

	it('keeps it on an element a new render tag swapped in', async () => {
		const { rerender } = render(RenderStyleSwap);
		await rerender({ tag: 'section' });
		await tick();
		const part = screen.getByTestId('part');
		expect(part.tagName).toBe('SECTION');
		part.style.setProperty('pointer-events', 'none');
		await rerender({ color: 'blue' });
		await tick();

		expect(part.style.color).toBe('blue');
		expect(part.style.pointerEvents).toBe('none');
	});
});
