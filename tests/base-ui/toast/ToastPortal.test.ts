// Ported from mui/base-ui packages/react/src/toast/portal/ToastPortal.test.tsx @ v1.9.0
import { describe } from 'vitest';
import { Toast } from '../../../src/index.js';
import { createRenderer, describeConformance } from '../../utils/index.js';

describe('<Toast.Portal />', () => {
	const { render } = createRenderer();

	describeConformance(Toast.Portal, () => ({
		refInstanceof: window.HTMLDivElement,
		render,
	}));
});
