// Ported from mui/base-ui packages/react/src/utils/useSwipeDismiss.ts @ v1.9.0
// PORT: only the helpers Toast needs so far. Drawer ports the hook itself.
export type SwipeDirection = 'up' | 'down' | 'left' | 'right';

export function getDisplacement(direction: SwipeDirection, deltaX: number, deltaY: number) {
	switch (direction) {
		case 'up':
			return -deltaY;
		case 'down':
			return deltaY;
		case 'left':
			return -deltaX;
		case 'right':
			return deltaX;
		default:
			return 0;
	}
}
