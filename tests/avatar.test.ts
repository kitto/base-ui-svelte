import { render, screen, waitFor } from '@testing-library/svelte';
import { axe } from './utils/axe.js';
import { describe, expect, it } from 'vitest';
import AvatarTest from './avatar.test.svelte';

describe('Avatar', () => {
	// TODO(needs-human): Base UI 1.9 preloads the image and mounts the <img> only once it loads (or
	// keeps it mounted with `keepMounted`), and shows the fallback with no delay. The snapshot's
	// hidden <img> and delayed fallback are old behaviour. AvatarImage.test.ts and
	// AvatarFallback.test.ts cover the 1.9 behaviour.
	// oxlint-disable-next-line vitest/no-disabled-tests
	it.skip('shows fallback while image is not loaded and hides image until loaded', async () => {
		render(AvatarTest);

		const image = screen.getByTestId('image');
		expect(image).toHaveAttribute('hidden');

		expect(screen.queryByTestId('fallback')).toBeNull();

		image.dispatchEvent(new Event('error'));
		await waitFor(() => {
			expect(screen.getByTestId('fallback')).toHaveTextContent('AD');
		});
	});

	it('has no axe violations', async () => {
		const { container } = render(AvatarTest);
		expect(await axe(container)).toHaveNoViolations();
	});
});
