// Ported from mui/base-ui packages/react/src/menu/group/MenuGroup.test.tsx @ v1.9.0
import { expect, describe, it } from 'vitest';
import { Menu } from '../../../src/index.js';
import { createRenderer, describeConformance, screen, svelte } from '../../utils/index.js';

describe('<Menu.Group />', () => {
	const { render } = createRenderer();

	describeConformance(Menu.Group, () => ({
		render,
		refInstanceof: window.HTMLDivElement,
	}));

	it('renders a div with the `group` role', async () => {
		await render(svelte`<Menu.Group />`);
		expect(screen.getByRole('group')).toBeVisible();
	});
});
