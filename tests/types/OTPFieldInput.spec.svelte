<!--
	Ported from mui/base-ui packages/react/src/otp-field/input/OTPFieldInput.spec.tsx @ v1.9.0.
	Checked by `pnpm check`; never rendered. A JSX `render` callback becomes a snippet. Its props are
	untyped here, so Base UI's `expectType` checks on `props.disabled` and `props.readOnly` have no
	counterpart; the case checks that the props spread onto a native `<input>`. The `index` case is in
	OTPFieldRoot.spec.ts.
-->
<script lang="ts">
	import { OTPField } from '../../src/index.js';
</script>

<OTPField.Root length={1}>
	<OTPField.Input>
		{#snippet render({ children: _children, ...props })}
			<input {...props} />
		{/snippet}
	</OTPField.Input>
</OTPField.Root>
