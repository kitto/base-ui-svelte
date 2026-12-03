// Ported from mui/base-ui packages/react/src/floating-ui-react/components/FloatingTreeStore.ts @ v1.9.0
import type * as React from '../../../shims/react.js';
import type { FloatingNodeType, FloatingEvents } from '../types.js';
import { createEventEmitter } from '../utils/createEventEmitter.js';

/**
 * Stores and manages floating elements in a tree structure.
 * This is a backing store for the `FloatingTree` component.
 */
export class FloatingTreeStore {
	public readonly nodesRef: React.RefObject<Array<FloatingNodeType>> = { current: [] };

	public readonly events: FloatingEvents = createEventEmitter();

	public addNode(node: FloatingNodeType) {
		this.nodesRef.current.push(node);
	}

	public removeNode(node: FloatingNodeType) {
		const index = this.nodesRef.current.findIndex((n) => n === node);
		if (index !== -1) {
			this.nodesRef.current.splice(index, 1);
		}
	}
}
