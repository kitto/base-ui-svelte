// Ported from mui/base-ui packages/react/src/avatar/root/AvatarRoot.test.tsx @ v1.9.0
import { describe } from 'vitest';
import { Avatar } from '../../../src/index.js';
import { createRenderer, describeConformance } from '../../utils/index.js';

describe('<Avatar.Root />', () => {
	const { render } = createRenderer();

	describeConformance(Avatar.Root, () => ({
		render,
		refInstanceof: window.HTMLSpanElement,
	}));
});
