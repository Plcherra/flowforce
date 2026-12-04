import { readChecklistAddress } from "./checklistForms";

export function showShiftFillExtras(settings: unknown): boolean {
  return readChecklistAddress(settings) !== null;
}