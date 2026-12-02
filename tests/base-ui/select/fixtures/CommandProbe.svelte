<!-- Fixture for store.test.ts. Stands in for Base UI's `CommandProbe`: a descendant whose ref
     callback opens the select on the first commit. -->
<script lang="ts">
	import { useSelectRootContext } from '../../../../src/base/react/select/root/SelectRootContext.js';
	import { createChangeEventDetails } from '../../../../src/base/react/internals/createBaseUIEventDetails.js';
	import { REASONS } from '../../../../src/base/react/internals/reasons.js';

	let { probe }: { probe: { invoked: boolean } } = $props();

	const store = useSelectRootContext();

	function attach(element: HTMLDivElement) {
		if (element && !probe.invoked) {
			probe.invoked = true;
			store.context.setOpen(true, createChangeEventDetails(REASONS.none));
		}
	}
</script>

<div {@attach attach}></div>
