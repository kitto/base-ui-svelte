// Ported from mui/base-ui packages/utils/src/platform/env.ts @ v1.9.0
import { lowerUserAgent } from './shared.js';

/** Running in jsdom or HappyDOM (used by unit tests). */
export const jsdom = /jsdom|happydom/.test(lowerUserAgent);
