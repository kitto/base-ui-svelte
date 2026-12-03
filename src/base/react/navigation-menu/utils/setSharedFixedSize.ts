// Ported from mui/base-ui packages/react/src/navigation-menu/utils/setSharedFixedSize.ts @ v1.9.0
import * as NavigationMenuPopupCssVars from '../popup/NavigationMenuPopupCssVars.js';
import * as NavigationMenuPositionerCssVars from '../positioner/NavigationMenuPositionerCssVars.js';

export function setSharedFixedSize(
	popupElement: HTMLElement,
	positionerElement: HTMLElement,
	width: number,
	height: number,
) {
	popupElement.style.setProperty(NavigationMenuPopupCssVars.popupWidth, `${width}px`);
	popupElement.style.setProperty(NavigationMenuPopupCssVars.popupHeight, `${height}px`);
	positionerElement.style.setProperty(
		NavigationMenuPositionerCssVars.positionerWidth,
		`${width}px`,
	);
	positionerElement.style.setProperty(
		NavigationMenuPositionerCssVars.positionerHeight,
		`${height}px`,
	);
}
