// Ported from mui/base-ui packages/react/src/internals/resolvePopupLabel.ts @ v1.9.0
// PORT: a `render` snippet is opaque, so the label comes from the part's own props only. Base UI
// also reads `aria-label`/`aria-labelledby` off a `render` element's props.

interface PopupLabelProps {
	'aria-label'?: string | undefined;
	'aria-labelledby'?: string | undefined;
	render?: unknown;
}

export function resolvePopupLabel(
	props: PopupLabelProps,
	activeTriggerElement: Element | null,
	activeTriggerId: string | null,
) {
	const ariaLabel = props['aria-label'];
	let ariaLabelledBy = props['aria-labelledby'];

	if (ariaLabelledBy == null && !ariaLabel) {
		// Prefer the element's live id: a `render` element's own id wins over the registered one.
		ariaLabelledBy = activeTriggerElement
			? activeTriggerElement.id || undefined
			: activeTriggerId || undefined;
	}

	return ariaLabelledBy;
}
