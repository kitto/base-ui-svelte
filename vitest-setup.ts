import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/svelte';
import { afterEach, expect } from 'vitest';
import { toHaveNoViolations } from './tests/utils/axe.js';

expect.extend({ toHaveNoViolations });

afterEach(() => {
	cleanup();
});
