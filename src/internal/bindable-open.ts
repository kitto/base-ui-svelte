// Svelte-only. `open` is bindable on every Root that takes it (DIVERGENCES.md, "bind:open"). Base
// UI's Roots are controlled through `open` and `onOpenChange`; a bound `open` is the same as a
// parent that sets `open` from `onOpenChange`, so a Root hands its parts props whose
// `onOpenChange` also writes the new value back, unless the callback cancelled the change.

interface OpenChangeDetails {
	readonly isCanceled?: boolean;
}

interface OpenProps {
	open?: boolean | undefined;
	onOpenChange?: ((open: boolean, eventDetails: never) => void) | undefined;
}

/** Whether a bound `open` takes `next`: only when it is controlled and the change stood. */
export function shouldWriteOpen(
	current: boolean | undefined,
	eventDetails: OpenChangeDetails | undefined,
): boolean {
	return current !== undefined && !eventDetails?.isCanceled;
}

/**
 * `props` with the bound `open` and an `onOpenChange` that writes back to it. Read it in a
 * `$derived`, so the parts see a new object when any prop changes.
 */
export function withBindableOpen<P extends OpenProps>(
	props: Omit<P, 'open'>,
	getOpen: () => boolean | undefined,
	setOpen: (open: boolean) => void,
): P {
	const open = getOpen();
	const onOpenChange = props.onOpenChange as
		| ((open: boolean, eventDetails: OpenChangeDetails) => void)
		| undefined;
	return {
		...props,
		...(open === undefined ? {} : { open }),
		onOpenChange(next: boolean, eventDetails: OpenChangeDetails) {
			onOpenChange?.(next, eventDetails);
			if (shouldWriteOpen(getOpen(), eventDetails)) {
				setOpen(next);
			}
		},
	} as unknown as P;
}
