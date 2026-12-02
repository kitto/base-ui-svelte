// Public types for Input, following Base UI 1.9's `Input.Props` and `Input.State`.
import type {
	FieldControlChangeEventDetails,
	FieldControlChangeEventReason,
	FieldControlProps,
	FieldControlState,
} from '../field/types.js';

export interface InputState extends FieldControlState {}
export interface InputProps extends FieldControlProps {}
export type InputChangeEventReason = FieldControlChangeEventReason;
export type InputChangeEventDetails = FieldControlChangeEventDetails;
