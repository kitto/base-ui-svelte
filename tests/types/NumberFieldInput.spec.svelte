<!--
	Ported from mui/base-ui packages/react/src/number-field/input/NumberFieldInput.spec.tsx @ v1.9.0.
	Checked by `pnpm check`; never rendered. A JSX `render` callback becomes a snippet. Its props are
	untyped here, so Base UI's `expectType` checks on `props.disabled` and `props.readOnly` have no
	counterpart; the case checks that the props spread onto a native `<input>`.
-->
<script lang="ts">
	import { NumberField } from '../../src/index.js';
</script>

<NumberField.Input>
	{#snippet render({ children: _children, ...props })}
		<input {...props} />
	{/snippet}
</NumberField.Input>
