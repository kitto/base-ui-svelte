<!--
	Render snippets used by describeConformance. Snippets cannot be declared in TypeScript, so the
	suite imports them from here. `Element` in Base UI's suite is 'div' or 'button'; each snippet
	comes in both forms.
-->
<script module lang="ts">
	import { mergeProps } from '../../src/merge-props/index.js';
	import type { RenderProps } from '../../src/internal/render.js';

	export const captured: { renderRef: Element | null } = { renderRef: null };

	function captureRenderRef(node: Element) {
		captured.renderRef = node;
		return () => {
			if (captured.renderRef === node) captured.renderRef = null;
		};
	}

	function withoutChildren(props: RenderProps) {
		const { children, ...rest } = props;
		return { children, rest };
	}

	export {
		customRootDiv,
		customRootButton,
		wrappedDiv,
		wrappedButton,
		wrappedNoWrapperDiv,
		wrappedNoWrapperButton,
		refCaptureDiv,
		refCaptureButton,
		classDiv,
		classButton,
		styleDiv,
		styleButton,
	};
</script>

{#snippet customRootDiv(props: RenderProps)}
	{@const { children, rest } = withoutChildren(props)}
	<div {...rest} data-testid="custom-root">{@render children?.()}</div>
{/snippet}
{#snippet customRootButton(props: RenderProps)}
	{@const { children, rest } = withoutChildren(props)}
	<button {...rest} data-testid="custom-root">{@render children?.()}</button>
{/snippet}

{#snippet wrappedDiv(props: RenderProps)}
	{@const { children, rest } = withoutChildren(props)}
	<div data-testid="base-ui-wrapper">
		<div {...rest} data-testid="wrapped">{@render children?.()}</div>
	</div>
{/snippet}
{#snippet wrappedButton(props: RenderProps)}
	{@const { children, rest } = withoutChildren(props)}
	<div data-testid="base-ui-wrapper">
		<button {...rest} data-testid="wrapped">{@render children?.()}</button>
	</div>
{/snippet}
{#snippet wrappedNoWrapperDiv(props: RenderProps)}
	{@const { children, rest } = withoutChildren(props)}
	<div {...rest} data-testid="wrapped">{@render children?.()}</div>
{/snippet}
{#snippet wrappedNoWrapperButton(props: RenderProps)}
	{@const { children, rest } = withoutChildren(props)}
	<button {...rest} data-testid="wrapped">{@render children?.()}</button>
{/snippet}

{#snippet refCaptureDiv(props: RenderProps)}
	{@const { children, rest } = withoutChildren(props)}
	<div data-testid="base-ui-wrapper">
		<div {...rest} {@attach captureRenderRef}>{@render children?.()}</div>
	</div>
{/snippet}
{#snippet refCaptureButton(props: RenderProps)}
	{@const { children, rest } = withoutChildren(props)}
	<div data-testid="base-ui-wrapper">
		<button {...rest} {@attach captureRenderRef}>{@render children?.()}</button>
	</div>
{/snippet}

{#snippet classDiv(props: RenderProps)}
	{@const { children, rest } = withoutChildren(props)}
	<div {...mergeProps(rest, { class: 'render-prop-classname' })}>{@render children?.()}</div>
{/snippet}
{#snippet classButton(props: RenderProps)}
	{@const { children, rest } = withoutChildren(props)}
	<button {...mergeProps(rest, { class: 'render-prop-classname' })}>{@render children?.()}</button>
{/snippet}

{#snippet styleDiv(props: RenderProps)}
	{@const { children, rest } = withoutChildren(props)}
	<div {...mergeProps(rest, { style: 'color: green' })} data-testid="custom-root">
		{@render children?.()}
	</div>
{/snippet}
{#snippet styleButton(props: RenderProps)}
	{@const { children, rest } = withoutChildren(props)}
	<button {...mergeProps(rest, { style: 'color: green' })} data-testid="custom-root">
		{@render children?.()}
	</button>
{/snippet}
