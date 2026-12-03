// Ported from mui/base-ui packages/utils/src/error.ts @ v1.9.0
import { createLogOnce } from './createLogOnce.js';

export const error = createLogOnce('error', 'Base UI');

export { reset } from './createLogOnce.js';
