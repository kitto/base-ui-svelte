// Ported from mui/base-ui packages/react/src/menu/arrow/MenuArrow.test.tsx @ v1.9.0
import { describe } from 'vitest';
import { Menu } from '../../../src/index.js';
import { createRenderer, describeConformance, svelte } from '../../utils/index.js';

describe('<Menu.Arrow />', () => {
	const { render } = createRenderer();

	describeConformance(Menu.Arrow, () => ({
		refInstanceof: window.HTMLDivElement,
		render,
		wrapper: svelte`
			<script lang="ts">let { Part, partProps, ref = $bindable() } = $props();</script>
			<Menu.Root open>
				<Menu.Portal>
					<Menu.Positioner>
						<Menu.Popup><Part {...partProps} bind:ref /></Menu.Popup>
					</Menu.Positioner>
				</Menu.Portal>
			</Menu.Root>
		`,
	}));
});
