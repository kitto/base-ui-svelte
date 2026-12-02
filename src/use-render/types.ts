// Ported from mui/base-ui packages/react/src/use-render/useRender.ts @ v1.9.0
// Public types for RenderElement, the Svelte counterpart of `useRender`. Svelte differences are
// listed in .upstream/DIVERGENCES.md under "useRender".
import type { Snippet } from 'svelte';
import type { HTMLAttributes } from 'svelte/elements';
import type { RefLike } from '../internal/refs.js';
import type {
	BaseUIComponentProps,
	RenderProp,
	RenderProps,
	StateAttributesMapping,
} from '../internal/render.js';

/** Base UI's `useRender.State`. */
// oxlint-disable-next-line typescript/no-empty-object-type
export interface RenderElementState {}

/** Base UI's `useRender.RenderProp`: a tag name, or a snippet of `(props, state)`. */
export type RenderElementRenderProp<State = Record<string, unknown>> = RenderProp<State>;

/** The props a `render` snippet receives, Base UI's `HTMLProps`. */
export type RenderElementRenderProps = RenderProps;

/**
 * The props of a component built on RenderElement, Base UI's `useRender.ComponentProps`: the
 * element's attributes plus `render`, `class`, `style` and a bindable `ref`.
 */
export type RenderElementComponentProps<
	El extends HTMLElement = HTMLElement,
	State = Record<string, unknown>,
> = Omit<HTMLAttributes<El>, 'class' | 'style'> & BaseUIComponentProps<State, El>;

/** Base UI's `useRender.Parameters`. */
export interface RenderElementProps<State = Record<string, unknown>> {
	/** A tag name or a snippet that replaces the default element. */
	render?: RenderElementRenderProp<State> | undefined;
	/** The rendered element. Bindable. */
	ref?: HTMLElement | null | undefined;
	/** More refs that receive the rendered element, Base UI's array form of `ref`. */
	refs?: RefLike | ReadonlyArray<RefLike | null | undefined> | null | undefined;
	/**
	 * The state of the component, passed as the second argument to a `render` snippet.
	 * State properties are converted to data-* attributes.
	 */
	state?: State | undefined;
	/** Custom mapping for converting state properties to data-* attributes. */
	stateAttributesMapping?: StateAttributesMapping<State> | undefined;
	/**
	 * Props to spread on the rendered element. Event handlers merge, `class` and `style` join, and
	 * other props overwrite the state's data-* attributes.
	 */
	props?: Record<string | symbol, unknown> | undefined;
	/**
	 * If `false`, nothing is rendered.
	 * @default true
	 */
	enabled?: boolean | undefined;
	/**
	 * The tag to render when `render` is not a tag or a snippet.
	 * @default 'div'
	 */
	defaultTagName?: keyof HTMLElementTagNameMap | (string & {}) | undefined;
	/** The element's content. */
	children?: Snippet | undefined;
}
