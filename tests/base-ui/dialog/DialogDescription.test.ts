// Ported from mui/base-ui packages/react/src/dialog/description/DialogDescription.test.tsx @ v1.9.0
import { describe } from 'vitest';
import { Dialog } from '../../../src/index.js';
import { createRenderer, describeConformance, svelte } from '../../utils/index.js';

describe('<Dialog.Description />', () => {
	const { render } = createRenderer();

	describeConformance(Dialog.Description, () => ({
		refInstanceof: window.HTMLParagraphElement,
		render,
		wrapper: svelte`
			<script lang="ts">let { Part, partProps, ref = $bindable() } = $props();</script>
			<Dialog.Root open modal={false}>
				<Dialog.Portal>
					<Dialog.Popup><Part {...partProps} bind:ref /></Dialog.Popup>
				</Dialog.Portal>
			</Dialog.Root>
		`,
	}));
});
