// Ported from mui/base-ui packages/react/src/dialog/root/DialogRoot.test.tsx @ v1.9.0
import { describe, beforeEach } from 'vitest';
import { Dialog } from '../../../src/index.js';
import {
	createRenderer,
	dialogRootSharedTests,
	popupConformanceTests,
	svelte,
} from '../../utils/index.js';

describe('<Dialog.Root />', () => {
	const { render } = createRenderer();

	beforeEach(() => {
		globalThis.BASE_UI_ANIMATIONS_DISABLED = true;
	});

	popupConformanceTests({
		createComponent: svelte`
			<script lang="ts">let { root, trigger, portal, popup } = $props();</script>
			<Dialog.Root {...root}>
				<Dialog.Trigger {...trigger}>Open dialog</Dialog.Trigger>
				<Dialog.Portal {...portal}>
					<Dialog.Popup {...popup}>Dialog</Dialog.Popup>
				</Dialog.Portal>
			</Dialog.Root>
		`,
		render,
		triggerMouseAction: 'click',
		expectedPopupRole: 'dialog',
	});

	dialogRootSharedTests({ parts: Dialog, popupRole: 'dialog', render });
});
