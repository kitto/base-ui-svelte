<!-- Base UI's `OTPField` test helper from OTPFieldRoot.test.tsx (and `OTPFieldTest` from OTPFieldInput.test.tsx) @ v1.9.0. -->
<script lang="ts">
	import { OTPField } from '../../../../src/index.js';
	import type { OTPFieldRootProps } from '../../../../src/otp-field/types.js';

	const OTP_LENGTH = 6;

	let props: Omit<OTPFieldRootProps, 'children' | 'length'> = $props();
</script>

<OTPField.Root length={OTP_LENGTH} {...props}>
	{#each { length: OTP_LENGTH } as _, index (index)}
		<OTPField.Input />
	{/each}
</OTPField.Root>
