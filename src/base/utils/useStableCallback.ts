// Svelte shim for mui/base-ui packages/utils/src/useStableCallback.ts @ v1.9.0
// Svelte closures read props through getters, so a function created during init already sees the
// latest values. The identity is stable by construction.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function useStableCallback<T extends (...args: any[]) => any>(callback: T): T;
export function useStableCallback(callback: undefined): () => void;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function useStableCallback<T extends (...args: any[]) => any>(callback: T | undefined) {
	return callback ?? (() => {});
}
