// Ported from mui/base-ui packages/utils/src/testUtils.ts @ v1.9.0 (the type helpers only).
type IfEquals<T, U, Y = unknown, N = never> =
	(<G>() => G extends T ? 1 : 2) extends <G>() => G extends U ? 1 : 2 ? Y : N;

/**
 * Compile-time check that `Actual` is exactly `Expected`. Does nothing at runtime.
 */
export function expectType<Expected, Actual>(_actual: IfEquals<Actual, Expected, Actual>): void {}
