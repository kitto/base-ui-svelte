// Svelte shim for mui/base-ui packages/utils/src/useRefWithInit.ts @ v1.9.0
// A component's script runs once, so a ref initialised there is initialised once.
export function useRefWithInit<T>(init: () => T): { current: T };
export function useRefWithInit<T, U>(init: (arg: U) => T, initArg: U): { current: T };
export function useRefWithInit(init: (arg?: unknown) => unknown, initArg?: unknown) {
	return { current: init(initArg) };
}
