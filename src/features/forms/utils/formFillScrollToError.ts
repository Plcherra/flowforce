import type { FieldErrors, FieldValues } from "react-hook-form";
import { yes } from "@/lib/flag";

export function scrollToFirstFormError<T extends FieldValues>(
  errors: FieldErrors<T>,
) {
  const firstKey = Object.keys(errors)[0];
  if (!firstKey) return;
  const element =
    document.querySelector<HTMLElement>(`[name="${firstKey}"]`) ??
    document.querySelector<HTMLElement>(`[data-field-id="${firstKey}"]`);
  element?.scrollIntoView({ behavior: "smooth", block: "center" });
  if (element && "focus" in element) {
    element.focus({ preventScroll: yes });
  }
}