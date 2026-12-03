// Ported from mui/base-ui packages/react/src/toast/utils/isRenderableNode.test.ts @ v1.9.0
import { expect, describe, it } from 'vitest';
import {
	hasRenderableChildren,
	isRenderableNode,
} from '../../../src/base/react/toast/utils/isRenderableNode.js';

describe('isRenderableNode', () => {
	it('treats renderable primitives as content', () => {
		expect(isRenderableNode(0)).toBe(true);
		expect(isRenderableNode(0n)).toBe(true);
		expect(isRenderableNode(Number.NaN)).toBe(true);
		expect(isRenderableNode('text')).toBe(true);
	});

	it('treats non-rendering values as empty', () => {
		expect(isRenderableNode(null)).toBe(false);
		expect(isRenderableNode(undefined)).toBe(false);
		expect(isRenderableNode(true)).toBe(false);
		expect(isRenderableNode(false)).toBe(false);
		expect(isRenderableNode('')).toBe(false);
	});

	it('recurses into arrays', () => {
		expect(isRenderableNode([])).toBe(false);
		expect(isRenderableNode([null, undefined, false])).toBe(false);
		expect(isRenderableNode([null, 0])).toBe(true);
		expect(isRenderableNode([[null]])).toBe(false);
		expect(isRenderableNode([[0]])).toBe(true);
	});
});

describe('hasRenderableChildren', () => {
	// PORT: a part passes its `render` and resolved `children` where Base UI passes the built
	// element, so `React.createElement('div', null, x)` becomes `{ children: x }`.
	it('requires an element whose children are renderable', () => {
		expect(hasRenderableChildren({ children: 'text' })).toBe(true);
		expect(hasRenderableChildren({ children: 0 })).toBe(true);
		expect(hasRenderableChildren({})).toBe(false);
		expect(hasRenderableChildren({ children: [] })).toBe(false);
		expect(hasRenderableChildren(null)).toBe(false);
		expect(hasRenderableChildren('text')).toBe(false);
	});
});
