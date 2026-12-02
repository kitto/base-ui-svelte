// Ported from mui/base-ui packages/react/src/select/popup/utils.ts @ v1.9.0
import type * as React from '../../../shims/react.js';

export function clearStyles(element: HTMLElement | null, originalStyles: React.CSSProperties) {
	if (element) {
		Object.assign(element.style, originalStyles);
	}
}

export const LIST_FUNCTIONAL_STYLES = {
	position: 'relative',
	maxHeight: '100%',
	overflowX: 'hidden',
	overflowY: 'auto',
} as const;
