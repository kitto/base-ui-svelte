// Ported from mui/base-ui packages/react/src/internals/useTransitionStatus.test.tsx @ v1.9.0
import { expect, describe, it, vi, afterEach } from 'vitest';
import { AnimationFrame } from '../../../src/base/utils/useAnimationFrame.js';
import { act, createRenderer, screen, svelte } from '../../utils/index.js';

describe('useTransitionStatus', () => {
	const { render } = createRenderer();

	afterEach(() => {
		vi.restoreAllMocks();
	});

	const Test = svelte`
		<script lang="ts">
			import { useTransitionStatus } from '../../../src/base/react/internals/useTransitionStatus.svelte.js';
			let { open }: { open: boolean } = $props();
			const status = useTransitionStatus(() => open);
		</script>
		<div data-testid="status" data-status={status.transitionStatus ?? 'none'}></div>
	`;

	it('does not request a frame for an element that mounts already open', async () => {
		const requestSpy = vi.spyOn(AnimationFrame, 'request');

		await render(Test, { props: { open: true } });

		expect(screen.getByTestId('status')).toHaveAttribute('data-status', 'none');
		expect(requestSpy).not.toHaveBeenCalled();
	});

	it('clears the starting status on the next frame after opening', async () => {
		const frames: FrameRequestCallback[] = [];
		vi.spyOn(AnimationFrame, 'request').mockImplementation((callback) => {
			frames.push(callback);
			return frames.length;
		});

		const { setProps } = await render(Test, { props: { open: false } });
		await setProps({ open: true });

		expect(screen.getByTestId('status')).toHaveAttribute('data-status', 'starting');
		expect(frames).toHaveLength(1);

		await act(async () => {
			frames[0]!(0);
		});

		expect(screen.getByTestId('status')).toHaveAttribute('data-status', 'none');
	});

	it('clears a stale ending status when reopened before the exit settles', async () => {
		const frames: FrameRequestCallback[] = [];
		vi.spyOn(AnimationFrame, 'request').mockImplementation((callback) => {
			frames.push(callback);
			return frames.length;
		});

		const { setProps } = await render(Test, { props: { open: true } });
		await setProps({ open: false });
		expect(screen.getByTestId('status')).toHaveAttribute('data-status', 'ending');

		await setProps({ open: true });
		expect(frames).toHaveLength(1);

		await act(async () => {
			frames[0]!(0);
		});

		expect(screen.getByTestId('status')).toHaveAttribute('data-status', 'none');
	});
});
