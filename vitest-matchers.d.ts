/// <reference types="@testing-library/jest-dom/vitest" />
/// <reference types="vitest/globals" />

declare module 'vitest' {
	interface Assertion<T> {
		toHaveNoViolations(): T;
		toBeInaccessible(): T;
	}
	interface AsymmetricMatchersContaining {
		toHaveNoViolations(): void;
		toBeInaccessible(): void;
	}
}

export {};
