// Ported from mui/base-ui packages/react/test/positionerConformanceTests.tsx @ v1.9.0
//
// Svelte shape: `createComponent` is a component that takes `{ root, trigger, positioner, popup,
// viewport }` and spreads each on its part; styles are CSS strings. The React fixtures'
// DirectionProvider, wrapper `<div>` and `useState` become PositionerHost props.
import type { Component } from 'svelte';
import { describe, expect, it } from 'vitest';
import type {
	Align,
	CollisionAvoidance,
	OffsetFunction,
	Side,
} from '../../src/base/react/internals/useAnchorPositioning.svelte.js';
import {
	act,
	isJSDOM,
	screen,
	waitFor,
	waitForPositioned,
	type createRenderer,
} from '../utils/index.js';
import PositionerHost from './PositionerHost.svelte';

// The anchor sits at the viewport origin and the popup is centered below it, so the positioner
// starts at x = (anchorWidth - popupWidth) / 2 and y = anchorHeight.
const anchorWidth = 72;
const anchorHeight = 36;
const popupWidth = 52;
const popupHeight = 24;
const baselineX = (anchorWidth - popupWidth) / 2;
const baselineY = anchorHeight;

const triggerStyle = `width: ${anchorWidth}px; height: ${anchorHeight}px; box-sizing: border-box;`;
const popupStyle = `width: ${popupWidth}px; height: ${popupHeight}px;`;

const offsetCases = [
	{
		prop: 'sideOffset',
		numberPosition: (offset: number) => ({ x: baselineX, y: baselineY + offset }),
		offsetFunction: ((data) => data.positioner.width + data.anchor.width) as OffsetFunction,
		functionPosition: { x: baselineX, y: baselineY + popupWidth + anchorWidth },
	},
	{
		prop: 'alignOffset',
		numberPosition: (offset: number) => ({ x: baselineX + offset, y: baselineY }),
		offsetFunction: ((data) => data.positioner.width) as OffsetFunction,
		functionPosition: { x: baselineX + popupWidth, y: baselineY },
	},
] as const;

const callbackDataCases: Array<{
	description: string;
	positioner: Pick<PositionerTestProps, 'side' | 'align'>;
	key: 'side' | 'align';
	direction: 'ltr' | 'rtl';
	expected: string;
}> = [
	{
		description: 'the latest side after a flip',
		positioner: { side: 'left' },
		key: 'side',
		direction: 'ltr',
		expected: 'right',
	},
	{
		description: 'the latest align after a flip',
		positioner: { side: 'right', align: 'start' },
		key: 'align',
		direction: 'ltr',
		expected: 'end',
	},
	{
		description: 'the logical side after a flip',
		positioner: { side: 'inline-start' },
		key: 'side',
		direction: 'ltr',
		expected: 'inline-end',
	},
	{
		description: 'the logical side in RTL mode',
		positioner: { side: 'inline-start' },
		key: 'side',
		direction: 'rtl',
		expected: 'inline-start',
	},
];

/**
 * Tests the anchor positioning behavior that every `*.Positioner` part shares through
 * `useAnchorPositioning`. All cases need real layout, so they run in the browser only.
 */
export function positionerConformanceTests(config: PositionerTestConfig) {
	const {
		render,
		createComponent,
		viewport: hasViewport = false,
		outsidePressCloses = false,
	} = config;

	function prepareProps(options: {
		positioner?: Partial<PositionerTestProps>;
		popup?: { style?: string };
		open?: boolean;
		viewport?: boolean;
	}): PositionerTestComponentProps {
		return {
			root: { open: options.open ?? true },
			trigger: { style: triggerStyle },
			positioner: { 'data-testid': 'positioner', ...options.positioner },
			popup: { style: options.popup?.style ?? popupStyle },
			viewport: options.viewport ?? false,
		};
	}

	function renderHost(
		componentProps: PositionerTestComponentProps,
		host: {
			direction?: 'ltr' | 'rtl';
			wrapperStyle?: string;
			api?: { setOpen?: (open: boolean) => void };
			viewportToggle?: boolean;
		} = {},
	) {
		return render(PositionerHost, {
			props: { Component: createComponent, componentProps, ...host },
		});
	}

	describe.skipIf(isJSDOM)('Positioner conformance', () => {
		describe.each(offsetCases)(
			'prop: $prop',
			({ prop, numberPosition, offsetFunction, functionPosition }) => {
				it('offsets the positioner when a number is specified', async () => {
					const offset = 7;
					await renderHost(prepareProps({ positioner: { [prop]: offset } }));

					const positioner = screen.getByTestId('positioner');
					const { x, y } = numberPosition(offset);
					expect(positioner.style.transform).toBe(`translate(${x}px, ${y}px)`);
					expect(positioner.getBoundingClientRect()).toMatchObject({ x, y });
				});

				it('offsets the positioner when a function is specified', async () => {
					await renderHost(prepareProps({ positioner: { [prop]: offsetFunction } }));

					const positioner = screen.getByTestId('positioner');
					const { x, y } = functionPosition;
					expect(positioner.style.transform).toBe(`translate(${x}px, ${y}px)`);
					expect(positioner.getBoundingClientRect()).toMatchObject({ x, y });
				});

				it.each(callbackDataCases)(
					'reads $description inside the function',
					async ({ positioner, key, direction, expected }) => {
						let value = 'none';
						const props = prepareProps({
							positioner: {
								...positioner,
								[prop]: ((data) => {
									value = data[key];
									return 0;
								}) satisfies OffsetFunction,
							},
						});

						await renderHost(props, { direction });

						expect(value).toBe(expected);
						expect(screen.getByTestId('positioner')).toHaveAttribute(`data-${key}`, expected);
					},
				);
			},
		);

		// https://github.com/mui/base-ui/issues/5131
		it('rests exactly at collisionPadding from the colliding edge', async () => {
			const collisionPadding = 12;
			const api: { setOpen?: (open: boolean) => void } = {};

			// Anchor pinned near the bottom so the bottom-side popup flips to the top and
			// collides with the top viewport edge.
			await renderHost(
				prepareProps({
					open: false,
					positioner: {
						side: 'bottom',
						sideOffset: 8,
						collisionPadding,
						collisionAvoidance: { fallbackAxisSide: 'none' },
					},
					popup: {
						style: 'width: 200px; height: 1000px; max-height: var(--available-height);',
					},
				}),
				{ wrapperStyle: 'position: fixed; bottom: 8px; left: 16px;', api },
			);
			await act(async () => api.setOpen?.(true));

			const positioner = screen.getByTestId('positioner');
			await waitFor(() => {
				expect(positioner).toHaveAttribute('data-side', 'top');
			});

			// The preferred-side bias used by flip() must not leak into the resting position:
			// the popup should sit exactly `collisionPadding` away from the top edge, not +1px.
			await waitFor(() => {
				expect(Math.round(positioner.getBoundingClientRect().top)).toBe(collisionPadding);
			});
		});

		it('uses transform positioning without Viewport', async () => {
			await renderHost(prepareProps({}));

			const positioner = screen.getByTestId('positioner');
			await waitFor(() => {
				expect(positioner.style.transform).toBe(`translate(${baselineX}px, ${baselineY}px)`);
			});
		});

		// oxlint-disable-next-line vitest/no-conditional-tests -- registered only for parts with a Viewport, as in Base UI
		if (hasViewport) {
			it('uses top/left positioning with Viewport', async () => {
				await renderHost(prepareProps({ viewport: true }));

				const positioner = screen.getByTestId('positioner');
				await waitForPositioned(positioner);
				expect(positioner.style.transform).toBe('');
				// A pass can measure the popup before it has a size, so wait for the final coordinates.
				await waitFor(() => {
					expect(positioner.style.left).toBe(`${baselineX}px`);
				});
				await waitFor(() => {
					expect(positioner.style.top).toBe(`${baselineY}px`);
				});
			});

			it('updates positioning when Viewport mounts and unmounts', async () => {
				// Svelte: `open` is bindable, so the toggle's outside press would close the popup
				// where Base UI keeps the prop until the parent updates it. Vetoing the close keeps
				// it open, as Base UI's fixture stays.
				const props = prepareProps({});
				const root = outsidePressCloses
					? {
							...props.root,
							onOpenChange: (_open: boolean, details: { cancel: () => void }) => details.cancel(),
						}
					: props.root;
				const { user } = await renderHost({ ...props, root }, { viewportToggle: true });
				const positioner = screen.getByTestId('positioner');
				const toggle = screen.getByRole('button', { name: 'Toggle Viewport' });

				expect(positioner.style.transform).toBe(`translate(${baselineX}px, ${baselineY}px)`);

				await user.click(toggle);
				await waitFor(() => {
					expect(positioner.style.transform).toBe('');
				});
				await waitFor(() => {
					expect(positioner.style.top).toBe(`${baselineY}px`);
				});

				await user.click(toggle);
				await waitFor(() => {
					expect(positioner.style.transform).toBe(`translate(${baselineX}px, ${baselineY}px)`);
				});
			});
		}
	});
}

export interface PositionerTestProps {
	'data-testid': string;
	side?: Side;
	align?: Align;
	sideOffset?: number | OffsetFunction;
	alignOffset?: number | OffsetFunction;
	collisionPadding?: number;
	collisionAvoidance?: CollisionAvoidance;
}

export interface PositionerTestComponentProps {
	/**
	 * Props to spread on the Root part.
	 */
	root: { open: boolean; onOpenChange?: (open: boolean, details: { cancel: () => void }) => void };
	/**
	 * Props to spread on the element the positioner is anchored to.
	 */
	trigger: { style: string };
	/**
	 * Props to spread on the Positioner part.
	 */
	positioner: PositionerTestProps;
	/**
	 * Props to spread on the Popup part.
	 */
	popup: { style: string };
	/**
	 * Whether to wrap the popup content in the component's Viewport part.
	 */
	viewport: boolean;
}

export interface PositionerTestConfig {
	/**
	 * Render function returned from `createRenderer`.
	 */
	render: ReturnType<typeof createRenderer>['render'];
	/**
	 * A component taking `PositionerTestComponentProps` that renders an open popup whose
	 * Positioner is anchored to an element at the viewport origin.
	 */
	createComponent: Component<any>;
	/**
	 * Whether the component has a Viewport part, which switches the positioner to top/left
	 * positioning.
	 * @default false
	 */
	viewport?: boolean;
	/**
	 * Svelte-only. Whether pressing outside the open popup closes it. With a bindable `open`, the
	 * close is written back to the unbound prop, so a test that presses outside vetoes it.
	 * @default false
	 */
	outsidePressCloses?: boolean;
}
