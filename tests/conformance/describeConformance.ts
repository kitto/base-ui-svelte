// Ported from mui/base-ui packages/react/test/describeConformance.tsx and conformanceTests/* @ v1.9.0
//
// Svelte shape: the suite takes the part component and an optional `wrapper` component that places
// it inside its root. A wrapper receives `{ Part, partProps, ref }` and must render
// `<Part {...partProps} bind:ref />`:
//
//   describeConformance(Dialog.Trigger, () => ({
//     refInstanceof: window.HTMLButtonElement,
//     render,
//     wrapper: svelte`
//       <script lang="ts">let { Part, partProps, ref = $bindable() } = $props();</script>
//       <Dialog.Root open modal={false}><Part {...partProps} bind:ref /></Dialog.Root>
//     `,
//   }));
//
// React's element form of `render` (`render={<div />}`) maps to a tag name; the function form maps
// to a snippet. See .upstream/PORTING.md.
import type { Component, Snippet } from 'svelte';
import { describe, expect, it } from 'vitest';
import { screen } from '../utils/index.js';
import ConformanceHost from './ConformanceHost.svelte';
import * as fixtures from './fixtures.svelte';

type RenderFn = (
	// eslint-disable-next-line @typescript-eslint/no-explicit-any
	component: Component<any>,
	options?: { props?: Record<string, unknown> },
) => Promise<unknown>;

export interface ConformanceOptions {
	render: RenderFn;
	refInstanceof: abstract new (...args: never[]) => unknown;
	/** @default 'div' */
	testRenderPropWith?: RenderElementName;
	button?: boolean;
	/** @default true */
	wrappingAllowed?: boolean;
	// eslint-disable-next-line @typescript-eslint/no-explicit-any
	wrapper?: Component<any>;
}

function randomStringValue() {
	return `s${Math.random().toString(36).slice(2)}`;
}

type AnySnippet = Snippet<[Record<string | symbol, unknown>, unknown]>;

type RenderElementName = 'div' | 'button' | 'label' | 'span' | 'a' | 'input';

function snippetFor(name: string, element: RenderElementName): AnySnippet {
	const key = `${name}${element[0].toUpperCase()}${element.slice(1)}` as keyof typeof fixtures;
	return fixtures[key] as unknown as AnySnippet;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function describeConformance(Part: Component<any>, getOptions: () => ConformanceOptions) {
	describe('Base UI component API', () => {
		runSuites(Part, getOptions);

		const { button = false, testRenderPropWith } = getOptions();
		// Registers a second suite for button parts, as Base UI's describeConformance does.
		// oxlint-disable-next-line vitest/no-conditional-tests
		if (button && testRenderPropWith === 'button') {
			describe('with a non-native button', () => {
				const nonNative = () => ({ ...getOptions(), testRenderPropWith: 'div' as const });
				testPropForwarding(Part, nonNative);
				testRenderProp(Part, nonNative);
			});
		}
	});
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function runSuites(Part: Component<any>, getOptions: () => ConformanceOptions) {
	testPropForwarding(Part, getOptions);
	testRefForwarding(Part, getOptions);
	testRenderProp(Part, getOptions);
	testClassName(Part, getOptions);
}

async function mount(
	// eslint-disable-next-line @typescript-eslint/no-explicit-any
	Part: Component<any>,
	options: ConformanceOptions,
	partProps: Record<string, unknown>,
	onRef?: (ref: unknown) => void,
) {
	await options.render(ConformanceHost, {
		props: { Wrapper: options.wrapper, Part, partProps, onRef },
	});
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function testPropForwarding(Part: Component<any>, getOptions: () => ConformanceOptions) {
	describe('prop forwarding', () => {
		it('forwards custom props to the default element', async () => {
			const otherProps = { lang: 'fr', 'data-foobar': randomStringValue() };
			await mount(Part, getOptions(), { 'data-testid': 'root', ...otherProps });
			const customRoot = screen.getByTestId('root');
			expect(customRoot).toHaveAttribute('lang', otherProps.lang);
			expect(customRoot).toHaveAttribute('data-foobar', otherProps['data-foobar']);
		});

		it('forwards custom props to the customized element defined with a function', async () => {
			const options = getOptions();
			const element = options.testRenderPropWith ?? 'div';
			const otherProps = {
				lang: 'fr',
				'data-foobar': randomStringValue(),
				...(options.button && { nativeButton: element === 'button' }),
			};
			await mount(Part, options, { render: snippetFor('customRoot', element), ...otherProps });
			const customRoot = screen.getByTestId('custom-root');
			expect(customRoot).toHaveAttribute('lang', otherProps.lang);
			expect(customRoot).toHaveAttribute('data-foobar', otherProps['data-foobar']);
		});

		it('forwards custom props to the customized element defined using JSX', async () => {
			// Svelte: the element form is a tag name.
			const options = getOptions();
			const element = options.testRenderPropWith ?? 'div';
			const otherProps = {
				lang: 'fr',
				'data-foobar': randomStringValue(),
				...(options.button && { nativeButton: element === 'button' }),
			};
			await mount(Part, options, {
				render: element,
				'data-testid': 'custom-root',
				...otherProps,
			});
			const customRoot = screen.getByTestId('custom-root');
			expect(customRoot.tagName).toBe(element.toUpperCase());
			expect(customRoot).toHaveAttribute('lang', otherProps.lang);
			expect(customRoot).toHaveAttribute('data-foobar', otherProps['data-foobar']);
		});

		it('forwards the custom `style` attribute defined on the component', async () => {
			await mount(Part, getOptions(), { style: { color: 'green' }, 'data-testid': 'custom-root' });
			const customRoot = screen.getByTestId('custom-root');
			expect(customRoot).toHaveAttribute('style');
			expect(customRoot.getAttribute('style')).toContain('color: green');
		});

		it('forwards the custom `style` attribute defined on the render element', async () => {
			const options = getOptions();
			const element = options.testRenderPropWith ?? 'div';
			await mount(Part, options, {
				render: snippetFor('style', element),
				...(options.button && { nativeButton: element === 'button' }),
			});
			const customRoot = screen.getByTestId('custom-root');
			expect(customRoot).toHaveAttribute('style');
			expect(customRoot.getAttribute('style')).toContain('color: green');
		});
	});
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function testRefForwarding(Part: Component<any>, getOptions: () => ConformanceOptions) {
	describe('ref', () => {
		it('attaches the ref', async () => {
			const options = getOptions();
			let ref: unknown = null;
			await mount(Part, options, {}, (value) => {
				ref = value;
			});
			expect(ref).toBeInstanceOf(options.refInstanceof);
		});
	});
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function testRenderProp(Part: Component<any>, getOptions: () => ConformanceOptions) {
	describe('prop: render', () => {
		it('renders a customized root element with a function', async () => {
			const options = getOptions();
			const element = options.testRenderPropWith ?? 'div';
			const wrappingAllowed = options.wrappingAllowed ?? true;
			const testValue = randomStringValue();
			await mount(Part, options, {
				render: snippetFor(wrappingAllowed ? 'wrapped' : 'wrappedNoWrapper', element),
				'data-test-value': testValue,
				...(options.button && { nativeButton: element === 'button' }),
			});
			expect(screen.queryAllByTestId('base-ui-wrapper')).toHaveLength(wrappingAllowed ? 1 : 0);
			expect(screen.queryByTestId('wrapped')).not.toBe(null);
			expect(screen.queryByTestId('wrapped')).toHaveAttribute('data-test-value', testValue);
		});

		it('renders a customized root element with an element', async () => {
			// Svelte: the element form is a tag name; it cannot add a wrapper.
			const options = getOptions();
			const element = options.testRenderPropWith ?? 'div';
			const testValue = randomStringValue();
			await mount(Part, options, {
				render: element,
				'data-testid': 'wrapped',
				'data-test-value': testValue,
				...(options.button && { nativeButton: element === 'button' }),
			});
			expect(screen.queryByTestId('wrapped')).not.toBe(null);
			expect(screen.queryByTestId('wrapped')!.tagName).toBe(element.toUpperCase());
			expect(screen.queryByTestId('wrapped')).toHaveAttribute('data-test-value', testValue);
		});

		it('should pass the ref to the custom component', async () => {
			const options = getOptions();
			const element = options.testRenderPropWith ?? 'div';
			let instanceFromRef: Element | null = null;
			await mount(
				Part,
				options,
				{
					render: snippetFor('wrapped', element),
					...(options.button && { nativeButton: element === 'button' }),
				},
				(value) => {
					instanceFromRef = value as Element | null;
				},
			);
			expect(instanceFromRef).not.toBe(null);
			expect(instanceFromRef!.tagName).toBe(element.toUpperCase());
			expect(instanceFromRef!).toHaveAttribute('data-testid', 'wrapped');
		});

		it('should merge the rendering element ref with the custom component ref', async () => {
			const options = getOptions();
			const element = options.testRenderPropWith ?? 'div';
			let refA: Element | null = null;
			await mount(
				Part,
				options,
				{
					render: snippetFor('refCapture', element),
					'data-testid': 'wrapped',
					...(options.button && { nativeButton: element === 'button' }),
				},
				(value) => {
					refA = value as Element | null;
				},
			);
			const refB = fixtures.captured.renderRef;
			expect(refA).not.toBe(null);
			expect(refA!.tagName).toBe(element.toUpperCase());
			expect(refA!).toHaveAttribute('data-testid', 'wrapped');
			expect(refB).not.toBe(null);
			expect(refB!.tagName).toBe(element.toUpperCase());
			expect(refB!).toHaveAttribute('data-testid', 'wrapped');
		});

		it('should merge the rendering element className with the custom component className', async () => {
			const options = getOptions();
			const element = options.testRenderPropWith ?? 'div';
			await mount(Part, options, {
				class: 'component-classname',
				render: snippetFor('class', element),
				'data-testid': 'test-component',
				...(options.button && { nativeButton: element === 'button' }),
			});
			const component = screen.getByTestId('test-component');
			expect(component.classList.contains('component-classname')).toBe(true);
			expect(component.classList.contains('render-prop-classname')).toBe(true);
		});

		it('should merge the rendering element resolved className with the custom component className', async () => {
			const options = getOptions();
			const element = options.testRenderPropWith ?? 'div';
			await mount(Part, options, {
				class: () => 'conditional-component-classname',
				render: snippetFor('class', element),
				'data-testid': 'test-component',
				...(options.button && { nativeButton: element === 'button' }),
			});
			const component = screen.getByTestId('test-component');
			expect(component.classList.contains('conditional-component-classname')).toBe(true);
			expect(component.classList.contains('render-prop-classname')).toBe(true);
		});
	});
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function testClassName(Part: Component<any>, getOptions: () => ConformanceOptions) {
	describe('prop: className', () => {
		it('should apply the className to the root element when passed as a string', async () => {
			await mount(Part, getOptions(), { class: 'test-class', 'data-testid': 'root' });
			expect(screen.getByTestId('root')).toHaveClass('test-class');
		});
	});
}
