// Ported from mui/base-ui packages/react/src/toast/description/ToastDescription.test.tsx @ v1.9.0
import { describe } from 'vitest';
import { Toast } from '../../../src/index.js';
import { createRenderer, describeConformance, svelte } from '../../utils/index.js';

describe('<Toast.Description />', () => {
	const { render } = createRenderer();

	describeConformance(Toast.Description, () => ({
		refInstanceof: window.HTMLParagraphElement,
		render,
		wrapper: svelte`
    	<script lang="ts">let { Part, partProps, ref = $bindable() } = $props();</script>
    	<Toast.Provider>
    		<Toast.Viewport>
    			<Toast.Root toast={{ id: 'test', title: 'Toast title', }}>
    				<Part {...partProps} bind:ref>description</Part>
    			</Toast.Root>
    		</Toast.Viewport>
    	</Toast.Provider>
    `,
	}));
});
