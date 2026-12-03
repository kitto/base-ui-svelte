// Ported from mui/base-ui packages/react/src/popover/arrow/PopoverArrow.test.tsx @ v1.9.0
import { describe } from 'vitest';
import { Popover } from '../../../src/index.js';
import { createRenderer, describeConformance, svelte } from '../../utils/index.js';

describe('<Popover.Arrow />', () => {
	const { render } = createRenderer();

	describeConformance(Popover.Arrow, () => ({
		refInstanceof: window.HTMLDivElement,
		render,
		wrapper: svelte`
			<script lang="ts">let { Part, partProps, ref = $bindable() } = $props();</script>
			<Popover.Root open>
				<Popover.Trigger>Trigger</Popover.Trigger>
				<Popover.Portal>
					<Popover.Positioner>
						<Popover.Popup><Part {...partProps} bind:ref /></Popover.Popup>
					</Popover.Positioner>
				</Popover.Portal>
			</Popover.Root>
		`,
	}));
});
