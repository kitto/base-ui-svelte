// Ported from mui/base-ui packages/react/src/slider/utils/test-utils.ts @ v1.9.0
// jsdom has no `Touch` constructor, so the touches fall back to plain objects with the same fields.
type Touches = Array<Pick<Touch, 'identifier' | 'clientX' | 'clientY'>>;

export function createTouches(touches: Touches) {
	return {
		changedTouches: touches.map((touch) =>
			typeof Touch === 'function'
				? new Touch({
						target: document.body,
						...touch,
					})
				: { target: document.body, ...touch },
		),
	};
}

export function getHorizontalSliderRect(width = 100) {
	return new DOMRect(0, 0, width, 10);
}
