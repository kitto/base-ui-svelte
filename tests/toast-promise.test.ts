import { describe, expect, it } from 'vitest';
import { createToastManager } from '../src/toast/index.js';

describe('ToastManager.promise', () => {
	// TODO(needs-human): base-ui-svelte's manager held its own toasts (`manager.toasts`) and took
	// options; a Base UI 1.9 manager only forwards calls to a Provider, and a string result fills
	// `description`, not `title`. tests/base-ui/toast/createToastManager.test.ts and
	// useToastManager.test.ts cover the 1.9 behaviour. This test needs rewriting or removing by a person.
	// oxlint-disable-next-line vitest/no-disabled-tests
	it.skip('shows loading then success', async () => {
		// @ts-expect-error base-ui-svelte API, see the skip note.
		const manager: any = createToastManager({ timeout: 5000 });

		const result = await manager.promise(Promise.resolve(42), {
			loading: 'Loading',
			success: (value) => `Got ${value}`,
			error: 'Failed',
		});

		expect(result).toBe(42);
		expect(manager.toasts).toHaveLength(1);
		expect(manager.toasts[0]?.title).toBe('Got 42');
		expect(manager.toasts[0]?.type).toBe('success');
	});

	// TODO(needs-human): base-ui-svelte's manager held its own toasts (`manager.toasts`) and took
	// options; a Base UI 1.9 manager only forwards calls to a Provider, and a string result fills
	// `description`, not `title`. tests/base-ui/toast/createToastManager.test.ts and
	// useToastManager.test.ts cover the 1.9 behaviour. This test needs rewriting or removing by a person.
	// oxlint-disable-next-line vitest/no-disabled-tests
	it.skip('shows error and rethrows', async () => {
		// @ts-expect-error base-ui-svelte API, see the skip note.
		const manager: any = createToastManager({ timeout: 5000 });

		await expect(
			manager.promise(Promise.reject(new Error('boom')), {
				loading: 'Loading',
				success: 'Ok',
				error: (error) => (error instanceof Error ? error.message : 'Failed'),
			}),
		).rejects.toThrow('boom');

		expect(manager.toasts).toHaveLength(1);
		expect(manager.toasts[0]?.title).toBe('boom');
		expect(manager.toasts[0]?.type).toBe('error');
	});
});
