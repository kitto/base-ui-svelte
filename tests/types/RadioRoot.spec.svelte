<!--
	Ported from mui/base-ui packages/react/src/radio/root/RadioRoot.spec.tsx @ v1.9.0 (the cases
	without an explicit generic). Checked by `pnpm check`; never rendered. Markup cannot pass a
	generic, so the `<Radio.Root<T>>` cases are in RadioRoot.spec.ts.
-->
<script lang="ts">
	import { Radio } from '../../src/index.js';

	const value = 'a';
</script>

<Radio.Root {value} />
<Radio.Root value={1} />
<Radio.Root value={null} />
