// Ported from mui/base-ui packages/react/src/toast/title/ToastTitle.test.tsx @ v1.9.0
import { describe } from 'vitest';
import { Toast } from '../../../src/index.js';
import { createRenderer, describeConformance, svelte } from '../../utils/index.js';

describe('<Toast.Title />', () => {
	const { render } = createRenderer();

	describeConformance(Toast.Title, () => ({
		refInstanceof: window.HTMLHeadingElement,
		render,
		wrapper: svelte`
    	<script lang="ts">let { Part, partProps, ref = $bindable() } = $props();</script>
    	<Toast.Provider>
    		<Toast.Viewport>
    			<Toast.Root toast={{ id: 'test', title: 'Toast title', }}>
    				<Part {...partProps} bind:ref>title</Part>
    			</Toast.Root>
    		</Toast.Viewport>
    	</Toast.Provider>
    `,
	}));
});
