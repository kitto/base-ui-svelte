<!-- Ported from mui/base-ui packages/react/src/toast/utils/test-utils.tsx @ v1.9.0 (Button) -->
<script lang="ts">
	import { Toast } from '../../../../src/index.js';

	const { add } = Toast.useToastManager();
</script>

<button
	type="button"
	onclick={() => {
		add({
			title: 'title',
			description: 'description',
			actionProps: {
				id: 'action',
				children: 'action',
			},
		});
	}}
>
	add
</button>
