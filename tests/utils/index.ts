// Test helpers that mirror the names Base UI's tests import from `@mui/internal-test-utils`
// and `#test-utils`, so ported tests read like their source.
import { configure, fireEvent as baseFireEvent } from '@testing-library/dom';
import {
	render as baseRender,
	screen,
	waitFor as baseWaitFor,
	within,
	type RenderResult,
} from '@testing-library/svelte';
import { userEvent } from '@testing-library/user-event';
import { createTestProps } from './props.svelte.js';
import { flushSync, tick, type Component } from 'svelte';
import { afterEach, beforeEach, vi } from 'vitest';

export { screen, within };

/**
 * `@testing-library/react` runs every `waitFor` and `findBy*` query inside an async wrapper that
 * ends with a 0ms macrotask. Base UI's tests rely on it: events the browser dispatches after the
 * awaited state (a `transitionend` after the animation's `finished` promise, or a scroll lock
 * applied in a `setTimeout(0)`) have landed when the query resolves.
 */
configure({
	asyncWrapper: async (callback) => {
		const result = await callback();
		await new Promise<void>((resolve) => {
			setTimeout(resolve, 0);
			if (vi.isFakeTimers()) vi.advanceTimersByTime(0);
		});
		return result;
	},
});

export const waitFor = baseWaitFor;
export { svelte } from './inline.js';
export { axe, toHaveNoViolations } from './axe.js';
export { describeConformance } from '../conformance/describeConformance.js';
export { popupFocusPropsTests } from '../conformance/popupFocusPropsTests.js';
export { dialogRootSharedTests } from '../conformance/dialogRootSharedTests.js';
export { popupConformanceTests } from '../conformance/popupConformanceTests.js';
export { popupListConformanceTests } from '../conformance/popupListConformanceTests.js';
export { detachedTriggersConformanceTests } from '../conformance/detachedTriggersConformanceTests.js';
export { viewportConformanceTests } from '../conformance/viewportConformanceTests.js';
export { positionerConformanceTests } from '../conformance/positionerConformanceTests.js';
export { waitForPositioned } from './waitForPositioned.js';
export { resetBrowserPointer } from './resetBrowserPointer.js';
export { isScrollLocked } from './scrollLock.js';
export { createFormDataSpy } from './formData.js';
export { enterWithMouse, firePointer, moveMouse, pressWithTouch } from './pointer.js';
export { expectEmptyDOMElement } from './emptyDOMElement.js';
export { pasteText } from './clipboard.js';

export const isJSDOM = typeof navigator !== 'undefined' && /jsdom/.test(navigator.userAgent);

// Captured before any test spies on `requestAnimationFrame`, so `render` can still wait for a frame
// when a test queues the component's frames itself.
const requestFrame = globalThis.requestAnimationFrame.bind(globalThis);

/**
 * A macrotask that fake timers leave alone. React's async `act` waits on one (`enqueueTask`)
 * before it finishes, so promise chains started during the work, such as floating-ui's
 * `computePosition`, settle and commit inside it.
 */
function macrotask(): Promise<void> {
	return new Promise((resolve) => {
		const channel = new MessageChannel();
		channel.port1.onmessage = () => {
			channel.port1.close();
			resolve();
		};
		channel.port2.postMessage(undefined);
	});
}

/** Settles Svelte: flushes pending effects, then lets queued promise work commit. */
export async function flushMicrotasks(): Promise<void> {
	flushSync();
	await tick();
	await macrotask();
	flushSync();
	await tick();
}

/** Runs `callback`, then lets Svelte settle. Mirrors React's `act`. */
export function act<T>(callback: () => T | Promise<T>): Promise<T> {
	const result = callback();
	// React's `act` commits a synchronous callback's updates before it returns, so a test that
	// doesn't await it (timers advanced inside `act`) still reads the updated DOM.
	if (!(result instanceof Promise)) flushSync();
	return (async () => {
		const value = await result;
		await flushMicrotasks();
		return value;
	})();
}

export function wait(ms: number): Promise<void> {
	return new Promise((resolve) => setTimeout(resolve, ms));
}

/** Waits for a single animation frame. */
export function waitSingleFrame(): Promise<void> {
	return new Promise((resolve) => {
		requestAnimationFrame(() => resolve());
	});
}

type FireEvent = typeof baseFireEvent;

/**
 * DOM Testing Library's fireEvent, flushed so the DOM reflects the event when it returns. It
 * returns the `dispatchEvent` result synchronously, as in Base UI's tests (Svelte Testing
 * Library's own fireEvent returns a promise).
 */
export const fireEvent = new Proxy(baseFireEvent, {
	apply(target, thisArg, args: Parameters<FireEvent>) {
		const result = Reflect.apply(target, thisArg, args);
		flushSync();
		return result;
	},
	get(target, key: string) {
		const value = Reflect.get(target, key);
		if (typeof value !== 'function') return value;
		// As React Testing Library's fireEvent (which Base UI's tests use): `focus` and `blur` also
		// fire `focusin` and `focusout` first, so native focusin/focusout listeners see them.
		const paired = key === 'focus' ? target.focusIn : key === 'blur' ? target.focusOut : undefined;
		return (...args: unknown[]) => {
			if (paired) (paired as (...a: unknown[]) => unknown)(...args);
			const result = (value as (...a: unknown[]) => unknown)(...args);
			flushSync();
			return result;
		};
	},
}) as unknown as {
	[K in keyof FireEvent]: (...args: Parameters<FireEvent[K]>) => boolean;
} & ((...args: Parameters<FireEvent>) => boolean);

export interface Clock {
	/** Advances fake time and flushes Svelte. */
	tick(ms: number): Promise<void>;
	runToLast(): Promise<void>;
	runAll(): Promise<void>;
	isReal(): boolean;
	/** Runs the enclosing `describe` with fake timers. */
	withFakeTimers(): void;
	restore(): void;
}

// Whether the installed fake clock follows real time. A renderer from another `createRenderer`
// in the same file can render under that clock (Base UI's tests mix them), and its user-event
// pauses then need real time as well.
let fakeClockAdvancesTime = false;

function createClock(
	defaultMode: 'fake' | 'real',
	clockOptions: { shouldAdvanceTime?: boolean } = {},
): Clock {
	let mode = defaultMode;
	const install = () => {
		fakeClockAdvancesTime = clockOptions.shouldAdvanceTime ?? false;
		vi.useFakeTimers({
			shouldAdvanceTime: clockOptions.shouldAdvanceTime ?? false,
			toFake: [
				'setTimeout',
				'clearTimeout',
				'setInterval',
				'clearInterval',
				'Date',
				'requestAnimationFrame',
				'cancelAnimationFrame',
				'performance',
			],
		});
	};

	beforeEach(() => {
		if (mode === 'fake') install();
	});
	afterEach(() => {
		vi.useRealTimers();
		fakeClockAdvancesTime = false;
		mode = defaultMode;
	});

	return {
		async tick(ms) {
			await vi.advanceTimersByTimeAsync(ms);
			await flushMicrotasks();
		},
		async runToLast() {
			await vi.runOnlyPendingTimersAsync();
			await flushMicrotasks();
		},
		async runAll() {
			await vi.runAllTimersAsync();
			await flushMicrotasks();
		},
		isReal() {
			return !vi.isFakeTimers();
		},
		withFakeTimers() {
			beforeEach(() => {
				mode = 'fake';
				install();
			});
		},
		restore() {
			vi.useRealTimers();
		},
	};
}

export interface RenderOptions<Props> {
	props?: Props;
	container?: HTMLElement;
}

export type BaseUIRenderResult<Props> = RenderResult<Component<Props & Record<string, unknown>>> & {
	user: ReturnType<typeof userEvent.setup>;
	/** Replaces props on the rendered component and flushes. */
	setProps(props: Partial<Props>): Promise<void>;
};

export interface CreateRendererOptions {
	clock?: 'fake' | 'real';
	/** As `@mui/internal-test-utils`' `clockOptions`: fake time also follows real time. */
	clockOptions?: { shouldAdvanceTime?: boolean };
}

export function createRenderer(options: CreateRendererOptions = {}) {
	const clock = createClock(options.clock ?? 'real', options.clockOptions);

	async function render<Props extends Record<string, unknown>>(
		component: Component<Props>,
		renderOptions: RenderOptions<Props> = {},
	): Promise<BaseUIRenderResult<Props>> {
		const [props, updateProps] = createTestProps((renderOptions.props ?? {}) as Props);
		const result = baseRender(component as Component<Props & Record<string, unknown>>, {
			props: props as Props & Record<string, unknown>,
			...(renderOptions.container ? { target: renderOptions.container } : {}),
		});
		await flushMicrotasks();
		// Let the animation frames the mount scheduled (an initial focus, say) run before the test
		// continues. React's slower first render gives them that time upstream; a fast Svelte mount
		// leaves them to race the test's first interaction. In jsdom (vitest-setup.ts) a frame is a 0ms
		// timer, which Node runs no sooner than 1ms later, so `flushMicrotasks` alone can return first.
		// Frames run in the order they were requested, so waiting for one more covers them.
		if (!vi.isFakeTimers()) {
			await new Promise((resolve) => requestFrame(resolve));
			await flushMicrotasks();
		}
		// As in `@mui/internal-test-utils`, a clock that follows real time leaves user-event's pauses to
		// real time, so animation frames scheduled during an interaction still run.
		const user = userEvent.setup(
			clock.isReal() || options.clockOptions?.shouldAdvanceTime || fakeClockAdvancesTime
				? {}
				: { advanceTimers: (ms) => vi.advanceTimersByTime(ms) },
		);
		async function rerender(nextProps: Partial<Props>) {
			// Base UI rerenders inside an async `act`, which renders only after the microtasks already
			// queued have run (a return focus queued by an unmount, say). `flushSync` would render first.
			await flushMicrotasks();
			flushSync(() => updateProps(nextProps));
		}
		return Object.assign(result, {
			user,
			rerender,
			async setProps(nextProps: Partial<Props>) {
				await rerender(nextProps);
				await flushMicrotasks();
			},
		});
	}

	return { render, clock };
}

/** React's act() warnings have no Svelte equivalent, so this is a no-op kept for test parity. */
export function ignoreActWarnings() {}
