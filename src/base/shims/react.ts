// Type-only stand-ins for the parts of React's namespace that Base UI uses in signatures.
// Copied Base UI files import this as `React` so their bodies stay byte-for-byte close to
// upstream. Anything that needs React at runtime is a hand port, never routed through here.
// Svelte delivers native DOM events, so React's synthetic event types map to the DOM ones.

export type RefObject<T> = { current: T };
export type MutableRefObject<T> = { current: T };
export type RefCallback<T> = (instance: T | null) => void | (() => void);
export type Ref<T> = RefCallback<T> | RefObject<T | null> | null;
export type Dispatch<A> = (value: A) => void;
export type SetStateAction<S> = S | ((prevState: S) => S);
export type DependencyList = readonly unknown[];
export type EffectCallback = () => void | (() => void);
export type Key = string | number | bigint;

export type SyntheticEvent<_T = Element, E = Event> = E;
export type FocusEvent<_T = Element> = globalThis.FocusEvent;
export type KeyboardEvent<_T = Element> = globalThis.KeyboardEvent;
export type MouseEvent<_T = Element, _E = globalThis.MouseEvent> = globalThis.MouseEvent;
export type PointerEvent<_T = Element> = globalThis.PointerEvent;
export type TouchEvent<_T = Element> = globalThis.TouchEvent;
export type ChangeEvent<_T = Element> = Event;
export type FormEvent<_T = Element> = Event;
export type MouseEventHandler<T = Element> = (event: MouseEvent<T>) => void;
export type PointerEventHandler<T = Element> = (event: PointerEvent<T>) => void;
export type KeyboardEventHandler<T = Element> = (event: KeyboardEvent<T>) => void;
export type TouchEventHandler<T = Element> = (event: TouchEvent<T>) => void;

export type CSSProperties = Record<string, string | number | undefined>;
export type AriaRole = string;
// Svelte attribute bags are plain records with lowercase event names.
export type HTMLProps<_T = Element> = Record<string, any>;
export type HTMLAttributes<_T = Element> = Record<string, any>;
export type ButtonHTMLAttributes<_T = Element> = Record<string, any>;
export type AnchorHTMLAttributes<_T = Element> = Record<string, any>;
export type LabelHTMLAttributes<_T = Element> = Record<string, any>;
export type AriaAttributes = Record<`aria-${string}`, any>;

// Render elements become snippets and component types become tag names.
export type ReactElement<_P = unknown> = unknown;
export type ReactNode = unknown;
export type ElementType = string;
export type ComponentPropsWithRef<_T = string> = Record<string, any>;
