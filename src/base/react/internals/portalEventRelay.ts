// Svelte-only. No Base UI counterpart.
// PORT: React bubbles an event from a portaled popup through the component tree, so a submenu's
// focus and keys reach the parent popup's and list's handlers although the DOM never nests them.
// Svelte events follow the DOM. A relay listens on the document instead and hands each event
// from a nested popup to the containers that would see it in React, innermost first, until one
// stops propagation.
import { isElement, isShadowRoot } from '@floating-ui/utils/dom';
import type { Attachment } from 'svelte/attachments';
import { ownerDocument } from '../../utils/owner.js';
import { contains, getTarget } from '../../utils/shadowDom.js';

type RelayHandler = (event: Event) => void;

interface RelayEntry {
	container: Element;
	handlers: Partial<Record<string, RelayHandler>>;
}

const entriesByDocument = new WeakMap<Document, Set<RelayEntry>>();
const listenersByDocument = new WeakMap<Document, Map<string, number>>();

/**
 * The element whose `aria-controls` names an ancestor of `node`, the way a submenu trigger names
 * its popup and a filter input names its list.
 */
function getControllingElement(node: Element, otherRoots: readonly Node[] = []): Element | null {
	const doc = ownerDocument(node);
	let element: Element | null = node;
	while (element) {
		const id = element.id;
		if (id) {
			const roots: Array<Document | ShadowRoot> = [doc];
			// The popup's own root, and the roots of the popups above it: a submenu portaled to the
			// document can be controlled by a trigger inside a parent popup's shadow root.
			for (const root of [element.getRootNode(), ...otherRoots]) {
				if (root !== doc && isShadowRoot(root) && !roots.includes(root)) {
					roots.push(root);
				}
			}
			for (const searchRoot of roots) {
				for (const candidate of searchRoot.querySelectorAll('[aria-controls]')) {
					if (
						candidate.getAttribute('aria-controls')?.split(/\s+/).includes(id) &&
						!contains(element, candidate)
					) {
						return candidate;
					}
				}
			}
		}
		element =
			element.parentElement ??
			(isShadowRoot(element.getRootNode()) ? (element.getRootNode() as ShadowRoot).host : null);
	}
	return null;
}

/** Whether `target` sits in a popup opened, directly or through other popups, from `container`. */
export function isInNestedPopup(container: Element, target: Element) {
	let node: Element | null = target;
	const roots: Node[] = [container.getRootNode()];
	// Each step climbs one popup level; menus nest only a few levels deep.
	for (let depth = 0; node && depth < 16; depth += 1) {
		const controller = getControllingElement(node, roots);
		if (!controller) {
			return false;
		}
		if (contains(container, controller)) {
			return true;
		}
		roots.push(controller.getRootNode());
		node = controller;
	}
	return false;
}

function withCurrentTarget(event: Event, currentTarget: Element): Event {
	return new Proxy(event, {
		get(target, key) {
			if (key === 'currentTarget') {
				return currentTarget;
			}
			const value = Reflect.get(target, key, target);
			return typeof value === 'function' ? value.bind(target) : value;
		},
	});
}

function dispatch(doc: Document, event: Event) {
	if (event.cancelBubble) {
		return;
	}
	const target = getTarget(event);
	// Realm-safe: a target in an iframe's document is not an instance of this window's `Element`.
	if (!isElement(target)) {
		return;
	}
	const entries = [...(entriesByDocument.get(doc) ?? [])].filter(
		(entry) =>
			entry.handlers[event.type] &&
			!contains(entry.container, target) &&
			isInNestedPopup(entry.container, target),
	);
	// Innermost first, as the event would bubble.
	entries.sort((a, b) => {
		if (a.container === b.container) {
			return 0;
		}
		return contains(b.container, a.container) ? -1 : 1;
	});
	for (const entry of entries) {
		entry.handlers[event.type]!(withCurrentTarget(event, entry.container));
		if (event.cancelBubble) {
			return;
		}
	}
}

function listen(doc: Document, type: string) {
	let counts = listenersByDocument.get(doc);
	if (!counts) {
		counts = new Map();
		listenersByDocument.set(doc, counts);
	}
	const count = counts.get(type) ?? 0;
	if (count === 0) {
		doc.addEventListener(type, relayListener);
	}
	counts.set(type, count + 1);
	return () => {
		const current = counts.get(type) ?? 1;
		if (current <= 1) {
			counts.delete(type);
			doc.removeEventListener(type, relayListener);
		} else {
			counts.set(type, current - 1);
		}
	};
}

function relayListener(this: Document, event: Event) {
	dispatch(this, event);
}

/**
 * An attachment that hands the element the events of popups nested in it, as React's portals
 * would. `getHandlers` is read on each event, so the handlers can change.
 */
export function relayNestedPopupEvents(
	types: readonly string[],
	getHandlers: () => Partial<Record<string, RelayHandler>>,
): Attachment<Element> {
	return (container) => {
		const doc = ownerDocument(container);
		const entry: RelayEntry = {
			container,
			get handlers() {
				return getHandlers();
			},
		};
		let entries = entriesByDocument.get(doc);
		if (!entries) {
			entries = new Set();
			entriesByDocument.set(doc, entries);
		}
		entries.add(entry);
		const cleanups = types.map((type) => listen(doc, type));
		return () => {
			entries.delete(entry);
			cleanups.forEach((cleanup) => cleanup());
		};
	};
}
