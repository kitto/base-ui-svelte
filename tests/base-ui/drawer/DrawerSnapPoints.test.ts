// Ported from mui/base-ui packages/react/src/drawer/root/DrawerSnapPoints.test.tsx @ v1.9.0
import { expect, describe, it } from 'vitest';
import { screen, waitFor } from '../../utils/index.js';
import { createRenderer, svelte } from '../../utils/index.js';
import type { DrawerSnapPoint } from '../../../src/base/react/drawer/root/DrawerRootContext.svelte.js';

const SnapPointProbe = svelte`
	<script lang="ts">
		import { useDrawerSnapPoints } from '../../../src/base/react/drawer/root/useDrawerSnapPoints.svelte.js';
		const snapPointsApi = useDrawerSnapPoints();
		const { resolvedSnapPoints, activeSnapPointOffset } = $derived(snapPointsApi);
	</script>
	<output data-testid="snap-point-probe">
		{JSON.stringify({ resolvedSnapPoints, activeSnapPointOffset })}
	</output>
`;

function setHeight(element: HTMLElement | null, value: number) {
	if (element) {
		Object.defineProperty(element, 'offsetHeight', { configurable: true, value });
	}
}

const SnapPointsCase = svelte`
	<script lang="ts">
		let { setHeight, SnapPointProbe, ...props } = $props();
		const { snapPoints, snapPoint, popupHeight = 300, viewportHeight = 400 } = $derived(props);
	</script>
	<Drawer.Root open modal={false} snapPoints={snapPoints} snapPoint={snapPoint}>
		<SnapPointProbe />
		<Drawer.Portal>
			<Drawer.Viewport {@attach (node) => { ((element) => setHeight(element, viewportHeight))(node); return () => ((element) => setHeight(element, viewportHeight))(null); }}>
				<Drawer.Popup data-testid="popup" {@attach (node) => { ((element) => setHeight(element, popupHeight))(node); return () => ((element) => setHeight(element, popupHeight))(null); }}>Drawer</Drawer.Popup>
			</Drawer.Viewport>
		</Drawer.Portal>
	</Drawer.Root>
`;

function readProbe() {
	return JSON.parse(screen.getByTestId('snap-point-probe').textContent || '{}') as {
		resolvedSnapPoints: Array<{ value: DrawerSnapPoint; height: number; offset: number }>;
		activeSnapPointOffset: number | null;
	};
}

describe('Drawer snap point composition', () => {
	const { render } = createRenderer();

	it('resolves supported units, filters invalid values, clamps heights, and keeps the last duplicate', async () => {
		const previousFontSize = document.documentElement.style.fontSize;
		document.documentElement.style.fontSize = '20px';

		try {
			await render(SnapPointsCase, {
				props: {
					snapPoints: [
						Number.NaN,
						'invalid',
						'invalidpx',
						'invalidrem',
						-1,
						'2rem',
						'100px',
						200,
						200.5,
						800,
					],
					snapPoint: 200,
					setHeight,
					SnapPointProbe,
				},
			});

			await waitFor(() => {
				expect(readProbe().resolvedSnapPoints).toEqual([
					{ value: -1, height: 0, offset: 300 },
					{ value: '2rem', height: 40, offset: 260 },
					{ value: '100px', height: 100, offset: 200 },
					{ value: 200.5, height: 200.5, offset: 99.5 },
					{ value: 800, height: 300, offset: 0 },
				]);
			});
			expect(readProbe().activeSnapPointOffset).toBe(99.5);
			expect(screen.getByTestId('popup').style.getPropertyValue('--drawer-snap-point-offset')).toBe(
				'99.5px',
			);
		} finally {
			document.documentElement.style.fontSize = previousFontSize;
		}
	});

	it('uses fractional and pixel snap points and resolves null or invalid active values as closed', async () => {
		const { setProps } = await render(SnapPointsCase, {
			props: { snapPoints: [0.5, 200, '2rem'], snapPoint: 200, setHeight, SnapPointProbe },
		});

		await waitFor(() => {
			expect(readProbe().activeSnapPointOffset).toBe(100);
		});

		await setProps({ snapPoints: [0.5, 200, '2rem'], snapPoint: null });
		expect(readProbe().activeSnapPointOffset).toBeNull();
		expect(screen.getByTestId('popup').style.getPropertyValue('--drawer-snap-point-offset')).toBe(
			'0px',
		);

		await setProps({ snapPoints: [0.5, 200, '2rem'], snapPoint: 'invalid' });
		expect(readProbe().activeSnapPointOffset).toBeNull();
	});

	it('produces no resolved snap point when the list is empty', async () => {
		await render(SnapPointsCase, { props: { snapPoints: [], setHeight, SnapPointProbe } });

		expect(readProbe().resolvedSnapPoints).toEqual([]);
		expect(readProbe().activeSnapPointOffset).toBeNull();
	});

	it('resolves a single snap point without a deduplication pass', async () => {
		await render(SnapPointsCase, {
			props: { snapPoints: ['100px'], snapPoint: '100px', setHeight, SnapPointProbe },
		});

		await waitFor(() => {
			expect(readProbe().resolvedSnapPoints).toEqual([
				{ value: '100px', height: 100, offset: 200 },
			]);
		});
		expect(readProbe().activeSnapPointOffset).toBe(200);
	});
});
