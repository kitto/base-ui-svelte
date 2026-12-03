// Ported from mui/base-ui packages/react/src/utils/closePart.tsx @ v1.9.0
// Svelte: the count is `$state` read through a getter, and the context is set with
// `setClosePartContext` instead of a Provider. Call both hooks during component init.
import { getContext, setContext } from 'svelte';
import { useIsoLayoutEffect } from '../../utils/useIsoLayoutEffect.svelte.js';

interface ClosePartContextValue {
	register: () => () => void;
}

const ClosePartContextKey = Symbol('ClosePartContext');

export function setClosePartContext(value: ClosePartContextValue | undefined) {
	setContext(ClosePartContextKey, value);
}

export function useClosePartCount() {
	let closePartCount = $state(0);

	function register() {
		closePartCount += 1;

		return () => {
			closePartCount = Math.max(0, closePartCount - 1);
		};
	}

	const context: ClosePartContextValue = { register };

	return {
		context,
		get hasClosePart() {
			return closePartCount > 0;
		},
	};
}

export function useClosePartRegistration() {
	const context = getContext<ClosePartContextValue | undefined>(ClosePartContextKey);

	useIsoLayoutEffect(
		() => {
			return context?.register();
		},
		() => [context],
	);
}
