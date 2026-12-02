<!--
	Ported from mui/base-ui packages/react/src/field/validity/FieldValidity.tsx @ v1.9.0
	Svelte: `children` is a snippet that receives the validity state.
-->
<script lang="ts">
	import { useFieldRootContext } from '../base/react/internals/field-root-context/FieldRootContext.svelte.js';
	import { getCombinedFieldValidityData } from '../base/react/field/utils/getCombinedFieldValidityData.js';
	import { useTransitionStatus } from '../base/react/internals/useTransitionStatus.svelte.js';
	import type { FieldValidityProps, FieldValidityState } from './types.js';

	let { children }: FieldValidityProps = $props();

	const field = useFieldRootContext(false);

	const combinedFieldValidityData = $derived(
		getCombinedFieldValidityData(field.validityData, field.invalid),
	);
	const isInvalid = $derived(combinedFieldValidityData.state.valid === false);
	const transition = useTransitionStatus(() => isInvalid);

	// `fieldValidityState` is handed straight to a public render prop, so its identity is observable:
	// consumers can pass it to a memoized child. Keep it stable across unrelated field-state changes
	// (focus, dirty, filled) so those children don't rerender when the validity itself is unchanged.
	const fieldValidityState: FieldValidityState = $derived({
		...combinedFieldValidityData,
		validity: combinedFieldValidityData.state,
		transitionStatus: transition.transitionStatus,
	});
</script>

{@render children(fieldValidityState)}
