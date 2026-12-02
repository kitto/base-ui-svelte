// Ported from mui/base-ui packages/react/src/merge-props/mergeProps.ts @ v1.9.0
//
// Merges props the way Base UI does. Objects are listed internal first, external last:
// - for ordinary keys the rightmost defined value wins;
// - `class` is merged rightmost first ("theirs ours");
// - `style` objects are merged (rightmost wins per property), strings are concatenated;
// - event handlers are chained rightmost first, and a handler can call
//   `event.preventBaseUIHandler()` to stop the handlers to its left;
// - a function in the list is a props getter: it receives everything merged so far and returns
//   the props to continue with.
//
// Svelte difference: DOM handlers receive native events, so every `Event` argument is made
// preventable, where Base UI only does this for React synthetic events.
import type { ClassValue } from 'svelte/elements';

export type BaseUIEvent<E extends Event = Event> = E & {
	preventBaseUIHandler: () => void;
	readonly baseUIHandlerPrevented?: boolean;
};

type Props = Record<string | symbol, unknown>;
type InputProps = object | ((props: Props) => Props) | null | undefined;

const EMPTY_PROPS: Props = Object.freeze({}) as Props;

export function mergeProps(...props: InputProps[]): Props {
	return mergePropsN(props);
}

export function mergePropsN(props: InputProps[]): Props {
	if (props.length === 0) return {};
	let merged = createInitialMergedProps(props[0]);
	for (let i = 1; i < props.length; i += 1) {
		merged = mergeInto(merged, props[i]);
	}
	return merged;
}

function isPropsGetter(input: InputProps): input is (props: Props) => Props {
	return typeof input === 'function';
}

function createInitialMergedProps(input: InputProps): Props {
	if (isPropsGetter(input)) {
		return { ...input(EMPTY_PROPS) };
	}
	const copied: Props = { ...input };
	for (const key of Object.keys(copied)) {
		const value = copied[key];
		if (isEventHandler(key, value) && typeof value === 'function') {
			copied[key] = wrapEventHandler(value as AnyFunction);
		}
	}
	for (const key of Object.getOwnPropertySymbols(input ?? {})) {
		copied[key] = (input as Props)[key];
	}
	return copied;
}

function mergeInto(merged: Props, rawInput: InputProps): Props {
	if (isPropsGetter(rawInput)) {
		return rawInput(merged);
	}
	if (!rawInput) return merged;
	const input = rawInput as Props;

	for (const key of Object.keys(input)) {
		const value = input[key];
		switch (key) {
			case 'style':
				merged.style = mergeStyles(merged.style, value);
				break;
			case 'class':
				merged.class = mergeClassNames(merged.class as ClassValue, value as ClassValue);
				break;
			default:
				if (isEventHandler(key, value)) {
					merged[key] = mergeEventHandlers(
						merged[key] as AnyFunction | undefined,
						value as AnyFunction | undefined,
					);
				} else {
					merged[key] = value;
				}
		}
	}
	for (const key of Object.getOwnPropertySymbols(input)) {
		merged[key] = input[key];
	}
	return merged;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyFunction = (...args: any[]) => unknown;

function isEventHandler(key: string, value: unknown): boolean {
	const code0 = key.charCodeAt(0);
	const code1 = key.charCodeAt(1);
	const code2 = key.charCodeAt(2);
	return (
		code0 === 111 /* o */ &&
		code1 === 110 /* n */ &&
		((code2 >= 65 && code2 <= 90) /* A-Z */ || (code2 >= 97 && code2 <= 122)) /* a-z */ &&
		(typeof value === 'function' || typeof value === 'undefined')
	);
}

function isEvent(value: unknown): value is Event {
	return typeof Event !== 'undefined' && value instanceof Event;
}

function mergeEventHandlers(ours: AnyFunction | undefined, theirs: AnyFunction | undefined) {
	if (!theirs) return ours;
	if (!ours) return wrapEventHandler(theirs);

	return (...args: unknown[]) => {
		const event = args[0];
		if (isEvent(event)) {
			const baseUIEvent = makeEventPreventable(event);
			const result = theirs(...args);
			if (!baseUIEvent.baseUIHandlerPrevented) {
				ours(...args);
			}
			return result;
		}
		const result = theirs(...args);
		ours(...args);
		return result;
	};
}

function wrapEventHandler(handler: AnyFunction) {
	return (...args: unknown[]) => {
		const event = args[0];
		if (isEvent(event)) makeEventPreventable(event);
		return handler(...args);
	};
}

export function makeEventPreventable<E extends Event>(event: E): BaseUIEvent<E> {
	const preventable = event as BaseUIEvent<E> & { baseUIHandlerPrevented?: boolean };
	if (typeof preventable.preventBaseUIHandler !== 'function') {
		preventable.preventBaseUIHandler = () => {
			preventable.baseUIHandlerPrevented = true;
		};
	}
	return preventable;
}

export function mergeClassNames(
	ours: ClassValue | undefined | null,
	theirs: ClassValue | undefined | null,
): ClassValue | undefined {
	const hasTheirs = theirs !== undefined && theirs !== null && theirs !== '';
	const hasOurs = ours !== undefined && ours !== null && ours !== '';
	if (hasTheirs && hasOurs) {
		if (typeof theirs === 'string' && typeof ours === 'string') return `${theirs} ${ours}`;
		return [theirs, ours];
	}
	if (hasTheirs) return theirs;
	if (hasOurs) return ours;
	return undefined;
}

export type StyleValue = string | Record<string, string | number | null | undefined>;

function toKebab(property: string): string {
	if (property.startsWith('--')) return property;
	return property.replace(/[A-Z]/g, (char) => `-${char.toLowerCase()}`);
}

/** Converts a style object (camelCase or kebab-case keys) to CSS text. */
// React appends `px` to numbers except on unitless properties. Base UI's style objects rely on it.
const UNITLESS = new Set([
	'animationIterationCount',
	'aspectRatio',
	'borderImageOutset',
	'borderImageSlice',
	'borderImageWidth',
	'columnCount',
	'columns',
	'flex',
	'flexGrow',
	'flexPositive',
	'flexShrink',
	'flexNegative',
	'flexOrder',
	'fontWeight',
	'gridArea',
	'gridColumn',
	'gridColumnEnd',
	'gridColumnStart',
	'gridRow',
	'gridRowEnd',
	'gridRowStart',
	'lineClamp',
	'lineHeight',
	'opacity',
	'order',
	'orphans',
	'scale',
	'tabSize',
	'widows',
	'zIndex',
	'zoom',
	'fillOpacity',
	'floodOpacity',
	'stopOpacity',
	'strokeMiterlimit',
	'strokeOpacity',
	'strokeWidth',
]);

function cssValue(key: string, value: unknown): string {
	if (typeof value === 'number' && value !== 0 && !key.startsWith('--') && !UNITLESS.has(key)) {
		return `${value}px`;
	}
	return String(value);
}

export function styleToString(style: unknown): string | undefined {
	if (style === undefined || style === null || style === '') return undefined;
	if (typeof style === 'string') return style;
	if (typeof style !== 'object') return undefined;
	const parts: string[] = [];
	for (const [key, value] of Object.entries(style as Record<string, unknown>)) {
		if (value === undefined || value === null || value === '') continue;
		parts.push(`${toKebab(key)}: ${cssValue(key, value)}`);
	}
	return parts.length ? parts.join('; ') : undefined;
}

export function mergeStyles(ours: unknown, theirs: unknown): StyleValue | undefined {
	if (theirs === undefined || theirs === null) return ours as StyleValue | undefined;
	if (ours === undefined || ours === null) return theirs as StyleValue;
	if (typeof ours === 'object' && typeof theirs === 'object') {
		return { ...(ours as Record<string, string>), ...(theirs as Record<string, string>) };
	}
	const a = styleToString(ours);
	const b = styleToString(theirs);
	if (!a) return b;
	if (!b) return a;
	return `${a.replace(/;\s*$/, '')}; ${b}`;
}
