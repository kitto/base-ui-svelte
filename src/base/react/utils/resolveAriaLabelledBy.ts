// Ported from mui/base-ui packages/react/src/utils/resolveAriaLabelledBy.ts @ v1.9.0

export function getDefaultLabelId(id: string | null | undefined) {
	return id == null ? undefined : `${id}-label`;
}

export function resolveAriaLabelledBy(
	fieldLabelId: string | undefined,
	localLabelId: string | undefined,
) {
	return fieldLabelId ?? localLabelId;
}
