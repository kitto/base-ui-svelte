// Ported from mui/base-ui packages/utils/src/warn.ts @ v1.9.0
import { createLogOnce } from './createLogOnce.js';

export const warn = createLogOnce('warn', 'Base UI');

export { reset } from './createLogOnce.js';
