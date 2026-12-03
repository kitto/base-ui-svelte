// Ported from mui/base-ui packages/react/src/menu/radio-group/MenuRadioGroup.test.tsx @ v1.9.0
import { expect, describe, it } from 'vitest';
import { Menu } from '../../../src/index.js';
import { createRenderer, describeConformance, screen, svelte } from '../../utils/index.js';

describe('<Menu.RadioGroup />', () => {
	const { render } = createRenderer();

	describeConformance(Menu.RadioGroup, () => ({
		render,
		refInstanceof: window.HTMLDivElement,
	}));

	it('renders a div with the `group` role', async () => {
		await render(svelte`<Menu.RadioGroup />`);
		expect(screen.getByRole('group')).toBeVisible();
	});
});
