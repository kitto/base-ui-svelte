<!--
	Render snippets used by describeConformance. Snippets cannot be declared in TypeScript, so the
	suite imports them from here. `Element` in Base UI's suite is 'div', 'button', 'label', 'span', 'a'
	or 'input' (a void element, so it renders no children);
	each snippet comes in every form.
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
		customRootLabel,
		customRootSpan,
		wrappedLabel,
		wrappedSpan,
		wrappedNoWrapperLabel,
		wrappedNoWrapperSpan,
		refCaptureLabel,
		refCaptureSpan,
		classLabel,
		classSpan,
		styleLabel,
		styleSpan,
		customRootA,
		customRootInput,
		wrappedA,
		wrappedInput,
		wrappedNoWrapperA,
		wrappedNoWrapperInput,
		refCaptureA,
		refCaptureInput,
		classA,
		classInput,
		styleA,
		styleInput,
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

{#snippet customRootLabel(props: RenderProps)}
	{@const { children, rest } = withoutChildren(props)}
	<label {...rest} data-testid="custom-root">{@render children?.()}</label>
{/snippet}
{#snippet customRootSpan(props: RenderProps)}
	{@const { children, rest } = withoutChildren(props)}
	<span {...rest} data-testid="custom-root">{@render children?.()}</span>
{/snippet}
{#snippet wrappedLabel(props: RenderProps)}
	{@const { children, rest } = withoutChildren(props)}
	<div data-testid="base-ui-wrapper">
		<label {...rest} data-testid="wrapped">{@render children?.()}</label>
	</div>
{/snippet}
{#snippet wrappedSpan(props: RenderProps)}
	{@const { children, rest } = withoutChildren(props)}
	<div data-testid="base-ui-wrapper">
		<span {...rest} data-testid="wrapped">{@render children?.()}</span>
	</div>
{/snippet}
{#snippet wrappedNoWrapperLabel(props: RenderProps)}
	{@const { children, rest } = withoutChildren(props)}
	<label {...rest} data-testid="wrapped">{@render children?.()}</label>
{/snippet}
{#snippet wrappedNoWrapperSpan(props: RenderProps)}
	{@const { children, rest } = withoutChildren(props)}
	<span {...rest} data-testid="wrapped">{@render children?.()}</span>
{/snippet}
{#snippet refCaptureLabel(props: RenderProps)}
	{@const { children, rest } = withoutChildren(props)}
	<div data-testid="base-ui-wrapper">
		<label {...rest} {@attach captureRenderRef}>{@render children?.()}</label>
	</div>
{/snippet}
{#snippet refCaptureSpan(props: RenderProps)}
	{@const { children, rest } = withoutChildren(props)}
	<div data-testid="base-ui-wrapper">
		<span {...rest} {@attach captureRenderRef}>{@render children?.()}</span>
	</div>
{/snippet}
{#snippet classLabel(props: RenderProps)}
	{@const { children, rest } = withoutChildren(props)}
	<label {...mergeProps(rest, { class: 'render-prop-classname' })}>{@render children?.()}</label>
{/snippet}
{#snippet classSpan(props: RenderProps)}
	{@const { children, rest } = withoutChildren(props)}
	<span {...mergeProps(rest, { class: 'render-prop-classname' })}>{@render children?.()}</span>
{/snippet}
{#snippet styleLabel(props: RenderProps)}
	{@const { children, rest } = withoutChildren(props)}
	<label {...mergeProps(rest, { style: 'color: green' })} data-testid="custom-root">
		{@render children?.()}
	</label>
{/snippet}
{#snippet styleSpan(props: RenderProps)}
	{@const { children, rest } = withoutChildren(props)}
	<span {...mergeProps(rest, { style: 'color: green' })} data-testid="custom-root">
		{@render children?.()}
	</span>
{/snippet}
{#snippet customRootA(props: RenderProps)}
	{@const { children, rest } = withoutChildren(props)}
	<a {...rest} data-testid="custom-root">{@render children?.()}</a>
{/snippet}
{#snippet wrappedA(props: RenderProps)}
	{@const { children, rest } = withoutChildren(props)}
	<div data-testid="base-ui-wrapper">
		<a {...rest} data-testid="wrapped">{@render children?.()}</a>
	</div>
{/snippet}
{#snippet wrappedNoWrapperA(props: RenderProps)}
	{@const { children, rest } = withoutChildren(props)}
	<a {...rest} data-testid="wrapped">{@render children?.()}</a>
{/snippet}
{#snippet refCaptureA(props: RenderProps)}
	{@const { children, rest } = withoutChildren(props)}
	<div data-testid="base-ui-wrapper">
		<a {...rest} {@attach captureRenderRef}>{@render children?.()}</a>
	</div>
{/snippet}
{#snippet classA(props: RenderProps)}
	{@const { children, rest } = withoutChildren(props)}
	<a {...mergeProps(rest, { class: 'render-prop-classname' })}>{@render children?.()}</a>
{/snippet}
{#snippet styleA(props: RenderProps)}
	{@const { children, rest } = withoutChildren(props)}
	<a {...mergeProps(rest, { style: 'color: green' })} data-testid="custom-root"
		>{@render children?.()}</a
	>
{/snippet}
{#snippet customRootInput(props: RenderProps)}
	{@const { rest } = withoutChildren(props)}
	<input {...rest} data-testid="custom-root" />
{/snippet}
{#snippet wrappedInput(props: RenderProps)}
	{@const { rest } = withoutChildren(props)}
	<div data-testid="base-ui-wrapper">
		<input {...rest} data-testid="wrapped" />
	</div>
{/snippet}
{#snippet wrappedNoWrapperInput(props: RenderProps)}
	{@const { rest } = withoutChildren(props)}
	<input {...rest} data-testid="wrapped" />
{/snippet}
{#snippet refCaptureInput(props: RenderProps)}
	{@const { rest } = withoutChildren(props)}
	<div data-testid="base-ui-wrapper">
		<input {...rest} {@attach captureRenderRef} />
	</div>
{/snippet}
{#snippet classInput(props: RenderProps)}
	{@const { rest } = withoutChildren(props)}
	<input {...mergeProps(rest, { class: 'render-prop-classname' })} />
{/snippet}
{#snippet styleInput(props: RenderProps)}
	{@const { rest } = withoutChildren(props)}
	<input {...mergeProps(rest, { style: 'color: green' })} data-testid="custom-root" />
{/snippet}
