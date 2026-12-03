// Ported from mui/base-ui packages/react/src/internals/reasons.ts @ v1.9.0
import * as REASONS from './reason-parts.js';

export { REASONS };
export type BaseUIEventReasons = typeof REASONS;
export type BaseUIEventReason = BaseUIEventReasons[keyof BaseUIEventReasons];
