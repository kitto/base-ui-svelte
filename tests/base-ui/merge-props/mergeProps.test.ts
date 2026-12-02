// Ported from mui/base-ui packages/react/src/merge-props/mergeProps.test.ts @ v1.9.0
// Svelte: `className` is `class`, DOM handlers are lowercase, and handlers receive native events.
import { expect, vi, describe, it } from 'vitest';
import { mergeProps, mergePropsN, type BaseUIEvent } from '../../../src/merge-props/index.js';

// Merged handlers are `unknown` in our untyped props record; call them through this.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const call = (handler: unknown, ...args: any[]) =>
	(handler as ((...a: any[]) => unknown) | undefined)?.(...args);

describe('mergeProps', () => {
	it('merges event handlers', () => {
		const theirProps = {
			onclick: vi.fn(),
			onkeydown: vi.fn(),
		};
		const ourProps = {
			onclick: vi.fn(),
			onpaste: vi.fn(),
		};
		const mergedProps = mergeProps(ourProps, theirProps);

		call(mergedProps.onclick, new MouseEvent('click'));
		call(mergedProps.onkeydown, new KeyboardEvent('keydown'));
		call(mergedProps.onpaste, new Event('paste'));

		expect(theirProps.onclick.mock.invocationCallOrder[0]).toBeLessThan(
			ourProps.onclick.mock.invocationCallOrder[0],
		);
		expect(theirProps.onclick.mock.calls.length).toBe(1);
		expect(ourProps.onclick.mock.calls.length).toBe(1);
		expect(theirProps.onkeydown.mock.calls.length).toBe(1);
		expect(ourProps.onpaste.mock.calls.length).toBe(1);
	});

	it('merges multiple event handlers', () => {
		const log: string[] = [];

		const mergedProps = mergeProps(
			{
				onclick() {
					log.push('3');
				},
			},
			{
				onclick() {
					log.push('2');
				},
			},
			{
				onclick() {
					log.push('1');
				},
			},
		);

		call(mergedProps.onclick, new MouseEvent('click'));
		expect(log).toEqual(['1', '2', '3']);
	});

	it('merges undefined event handlers', () => {
		const log: string[] = [];

		const mergedProps = mergeProps(
			{
				onclick() {
					log.push('3');
				},
			},
			{
				onclick: undefined,
			},
			{
				onclick() {
					log.push('1');
				},
			},
		);

		call(mergedProps.onclick, new MouseEvent('click'));
		expect(log).toEqual(['1', '3']);
	});

	it('makes a lone synthetic event handler preventable', () => {
		let prevented = false;

		const mergedProps = mergeProps(
			{},
			{
				onmousedown(event: BaseUIEvent<MouseEvent>) {
					event.preventBaseUIHandler();
					prevented = event.baseUIHandlerPrevented === true;
				},
			},
		);

		call(mergedProps.onmousedown, new MouseEvent('mousedown'));

		expect(prevented).toBe(true);
	});

	it('makes a first-position synthetic event handler preventable', () => {
		let prevented = false;

		const mergedProps = mergeProps(
			{
				onmousedown(event: BaseUIEvent<MouseEvent>) {
					event.preventBaseUIHandler();
					prevented = event.baseUIHandlerPrevented === true;
				},
			},
			{
				id: 'test-button',
			},
		);

		call(mergedProps.onmousedown, new MouseEvent('mousedown'));

		expect(prevented).toBe(true);
	});

	it('makes a first-position synthetic event handler preventable in mergePropsN', () => {
		let prevented = false;

		const mergedProps = mergePropsN([
			{
				onmousedown(event: BaseUIEvent<MouseEvent>) {
					event.preventBaseUIHandler();
					prevented = event.baseUIHandlerPrevented === true;
				},
			},
			{
				id: 'test-button',
			},
		]);

		call(mergedProps.onmousedown, new MouseEvent('mousedown'));

		expect(prevented).toBe(true);
	});

	it('makes a lone obscure synthetic event handler preventable', () => {
		let prevented = false;

		const mergedProps = mergeProps(
			{},
			{
				oncontextmenu(event: BaseUIEvent<MouseEvent>) {
					event.preventBaseUIHandler();
					prevented = event.baseUIHandlerPrevented === true;
				},
			},
		);

		call(mergedProps.oncontextmenu, new MouseEvent('contextmenu'));

		expect(prevented).toBe(true);
	});

	it('merges styles', () => {
		const theirProps = {
			style: { color: 'red' },
		};
		const ourProps = {
			style: { color: 'blue', backgroundColor: 'blue' },
		};
		const mergedProps = mergeProps(ourProps, theirProps);

		expect(mergedProps.style).toEqual({
			color: 'red',
			backgroundColor: 'blue',
		});
	});

	it('merges styles with undefined', () => {
		const theirProps = {
			style: { color: 'red' },
		};
		const ourProps = {};

		const mergedProps = mergeProps(ourProps, theirProps);

		expect(mergedProps.style).toEqual({
			color: 'red',
		});
	});

	it('does not merge styles if both are undefined', () => {
		const theirProps = {};
		const ourProps = {};
		const mergedProps = mergeProps(ourProps, theirProps);

		expect(mergedProps.style).toBe(undefined);
	});

	it('merges classs with rightmost first', () => {
		const theirProps = {
			class: 'external-class',
		};
		const ourProps = {
			class: 'internal-class',
		};
		const mergedProps = mergeProps(ourProps, theirProps);

		expect(mergedProps.class).toBe('external-class internal-class');
	});

	it('merges multiple classs', () => {
		const mergedProps = mergeProps(
			{
				class: 'class-1',
			},
			{
				class: 'class-2',
			},
			{
				class: 'class-3',
			},
		);

		expect(mergedProps.class).toBe('class-3 class-2 class-1');
	});

	it('merges classs with undefined', () => {
		const theirProps = {
			class: 'external-class',
		};
		const ourProps = {};

		const mergedProps = mergeProps(ourProps, theirProps);

		expect(mergedProps.class).toBe('external-class');
	});

	it('does not merge classs if both are undefined', () => {
		const theirProps = {};
		const ourProps = {};
		const mergedProps = mergeProps(ourProps, theirProps);

		expect(mergedProps.class).toBe(undefined);
	});

	it('does not prevent internal handler if event.preventBaseUIHandler() is not called', () => {
		let ran = false;

		const mergedProps = mergeProps(
			{
				onclick() {},
			},
			{
				onclick() {
					ran = true;
				},
			},
		);

		call(mergedProps.onclick, new MouseEvent('click'));

		expect(ran).toBe(true);
	});

	it('prevents internal handler if event.preventBaseUIHandler() is called', () => {
		let ran = false;

		const mergedProps = mergeProps(
			{
				onclick: function onclick3() {
					ran = true;
				},
			},
			{
				onclick: function onclick2() {
					ran = true;
				},
			},
			{
				onclick: function onclick1(event) {
					event.preventBaseUIHandler();
				},
			},
		);

		const event = new MouseEvent('click');
		call(mergedProps.onclick, event);

		expect(ran).toBe(false);
	});

	it('prevents handlers merged after event.preventBaseUIHandler() is called', () => {
		const log: string[] = [];

		const mergedProps = mergeProps(
			{
				onclick() {
					log.push('2');
				},
			},
			{
				onclick(event: BaseUIEvent<MouseEvent>) {
					event.preventBaseUIHandler();
					log.push('1');
				},
			},
			{
				onclick() {
					log.push('0');
				},
			},
		);

		call(mergedProps.onclick, new MouseEvent('click'));

		expect(log).toEqual(['0', '1']);
	});

	it.each([
		{ name: 'a boolean', eventArgument: true },
		{ name: 'a number', eventArgument: 13 },
		{ name: 'a string', eventArgument: 'newValue' },
		{ name: 'an object', eventArgument: { key: 'value' } },
		{ name: 'an array', eventArgument: ['value'] },
		{ name: 'a function', eventArgument: () => 'value' },
	])('handles non-standard event handlers called with $name', ({ eventArgument }) => {
		const log: string[] = [];

		const mergedProps = mergeProps(
			{
				onValueChange() {
					log.push('1');
				},
			},
			{
				onValueChange() {
					log.push('0');
				},
			},
		);

		call(mergedProps.onValueChange, eventArgument);

		expect(log).toEqual(['0', '1']);
	});

	it('forwards all arguments for a lone non-standard event handler', () => {
		const handler = vi.fn();

		const mergedProps = mergeProps(
			{},
			{
				onOpenChange: handler,
			},
		);

		const eventDetails = { reason: 'test' };
		call(mergedProps.onOpenChange, true, eventDetails);

		expect(handler).toHaveBeenCalledWith(true, eventDetails);
	});

	it('forwards all arguments for merged non-standard event handlers', () => {
		const log: Array<[string, boolean, { reason: string }]> = [];
		const eventDetails = { reason: 'test' };

		const mergedProps = mergeProps(
			{
				onOpenChange(open: boolean, details: { reason: string }) {
					log.push(['ours', open, details]);
				},
			},
			{
				onOpenChange(open: boolean, details: { reason: string }) {
					log.push(['theirs', open, details]);
				},
			},
		);

		call(mergedProps.onOpenChange, true, eventDetails);

		expect(log).toEqual([
			['theirs', true, eventDetails],
			['ours', true, eventDetails],
		]);
	});

	it('forwards additional arguments for synthetic event handlers', () => {
		const log: Array<[string, string]> = [];

		const mergedProps = mergeProps(
			{
				onmousedown(_event: BaseUIEvent<MouseEvent>, details: { reason: string }) {
					log.push(['ours', details.reason]);
				},
			},
			{
				onmousedown(_event: BaseUIEvent<MouseEvent>, details: { reason: string }) {
					log.push(['theirs', details.reason]);
				},
			},
		);

		call(mergedProps.onmousedown, new MouseEvent('mousedown'), {
			reason: 'pointer',
		});

		expect(log).toEqual([
			['theirs', 'pointer'],
			['ours', 'pointer'],
		]);
	});

	it('merges internal props so that the ones defined first override the ones defined later', () => {
		const mergedProps = mergeProps(
			{
				title: 'internal title 2',
			},
			{
				title: 'internal title 1',
			},
			{},
		);

		expect(mergedProps.title).toBe('internal title 1');
	});

	it('sets baseUIHandlerPrevented to true after calling preventBaseUIHandler()', () => {
		let observedFlag: boolean | undefined;

		const mergedProps = mergeProps(
			{
				onclick() {},
			},
			{
				onclick(event: BaseUIEvent<MouseEvent>) {
					event.preventBaseUIHandler();
					observedFlag = event.baseUIHandlerPrevented;
				},
			},
		);

		call(mergedProps.onclick, new MouseEvent('click'));

		expect(observedFlag).toBe(true);
	});

	describe('props getters', () => {
		it('calls the props getter with the props defined after it', () => {
			let observedProps;
			const propsGetter = vi.fn((props: Record<string | symbol, unknown>) => {
				observedProps = { ...props };
				return props;
			});

			mergeProps(
				{
					id: '2',
					class: 'test-class',
				},
				propsGetter,
				{
					id: '1',
					role: 'button',
				},
			);

			expect(propsGetter.mock.calls.length === 1).toBe(true);
			expect(observedProps).toEqual({ id: '2', class: 'test-class' });
		});

		it('calls the props getter with merged props defined after it', () => {
			let observedProps;
			const propsGetter = vi.fn((props: Record<string | symbol, unknown>) => {
				observedProps = { ...props };
				return props;
			});

			mergeProps(
				{
					role: 'button',
					class: 'test-class',
				},
				{
					role: 'tab',
				},
				propsGetter,
				{
					id: 'one',
				},
			);

			expect(propsGetter.mock.calls.length === 1).toBe(true);
			expect(observedProps).toEqual({
				role: 'tab',
				class: 'test-class',
			});
		});

		it('calls the props getter with an empty object if no props are defined after it', () => {
			let observedProps;
			const propsGetter = vi.fn((props: Record<string | symbol, unknown>) => {
				observedProps = { ...props };
				return props;
			});

			mergeProps(propsGetter, { id: '1' });

			expect(propsGetter.mock.calls.length === 1).toBe(true);
			expect(observedProps).toEqual({});
		});

		it('does not mutate a reused object returned by the first props getter', () => {
			const shared = { class: 'base' };

			const result = mergeProps(() => shared, {
				class: 'next',
			});

			expect(result).toEqual({
				class: 'next base',
			});
			expect(shared).toEqual({
				class: 'base',
			});
		});

		it('accepts the result of the props getter', () => {
			const propsGetter = () => ({ class: 'test-class' });
			const result = mergeProps(
				{
					id: 'two',
					role: 'tab',
				},
				{
					id: 'one',
				},
				propsGetter,
			);

			expect(result).toEqual({
				class: 'test-class',
			});
		});

		it('does not automatically prevent handlers that are manually called by getter handlers', () => {
			const log: string[] = [];

			const mergedProps = mergeProps(
				{
					onclick() {
						log.push('first-handler');
					},
				},
				(props: Record<string | symbol, unknown>) => ({
					onclick(event: BaseUIEvent<MouseEvent>) {
						// Call preventBaseUIHandler to signal prevention
						event.preventBaseUIHandler();
						log.push('getter-handler');
						// Manually calling the previous handler - this bypasses automatic prevention!
						call(props.onclick, new MouseEvent('click'));
					},
				}),
				{
					onclick() {
						// This handler does NOT call preventBaseUIHandler, so getter-handler runs
						log.push('last-handler');
					},
				},
			);

			call(mergedProps.onclick, new MouseEvent('click'));

			// last-handler runs first, then getter-handler (not prevented), then getter-handler
			// manually calls first-handler which runs despite preventBaseUIHandler being called
			expect(log).toEqual(['last-handler', 'getter-handler', 'first-handler']);
		});

		it('allows props getter handlers to check baseUIHandlerPrevented manually', () => {
			const log: string[] = [];

			const mergedProps = mergeProps(
				{
					onclick() {
						log.push('first-handler');
					},
				},
				(props: Record<string | symbol, unknown>) => ({
					onclick(event: BaseUIEvent<MouseEvent>) {
						// Call preventBaseUIHandler to signal prevention
						event.preventBaseUIHandler();
						log.push('getter-handler');
						// Check the flag before manually calling previous handlers - this respects prevention
						if (!event.baseUIHandlerPrevented) {
							call(props.onclick, new MouseEvent('click'));
						}
					},
				}),
				{
					onclick() {
						// This handler does NOT call preventBaseUIHandler, so getter-handler runs
						log.push('last-handler');
					},
				},
			);

			call(mergedProps.onclick, new MouseEvent('click'));

			// first-handler does NOT run because getter-handler checks the flag before calling it
			expect(log).toEqual(['last-handler', 'getter-handler']);
		});
	});
});
