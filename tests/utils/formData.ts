// Ported from mui/base-ui packages/react/test/formData.ts @ v1.9.0
import { vi } from 'vitest';

/**
 * Creates an `onsubmit` spy that prevents the submission and returns the form's entry for
 * `name`. Read it with `spy.mock.results.at(-1)?.value` (`null` when the entry is absent).
 */
export function createFormDataSpy(name: string) {
	return vi.fn((event: SubmitEvent) => {
		event.preventDefault();
		return new FormData(event.currentTarget as HTMLFormElement).get(name);
	});
}
