// Ported from mui/base-ui packages/react/src/input/Input.test.tsx @ v1.9.0
import { describe } from 'vitest';
import { Input } from '../../../src/index.js';
import { createRenderer, describeConformance } from '../../utils/index.js';

describe('<Input />', () => {
	const { render } = createRenderer();

	describeConformance(Input, () => ({
		refInstanceof: window.HTMLInputElement,
		render,
	}));
});
