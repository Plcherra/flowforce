import {
  availabilityAnchorDate,
  choiceFromPattern,
  type RepeatPattern,
} from "@/features/scheduling/utils/repeatPattern";
import type { RepeatEditorValue } from "@/features/availability/components/RepeatPatternEditor";
import type { AvailabilityGrid } from "@/features/availability/components/AvailabilityRequestForm";

export const hashAvailabilityGrid = (grid: AvailabilityGrid) =>
  JSON.stringify(grid, Object.keys(grid).sort());

export const cloneAvailabilityGrid = (grid: AvailabilityGrid): AvailabilityGrid => {
  const next: AvailabilityGrid = {};
  Object.entries(grid).forEach(([day, hours]) => {
    next[Number(day)] = [...(hours ?? [])];
  });
  return next;
};

export const availabilityEditorForPattern = (
  weekStart: string,
  day: number,
  pattern: RepeatPattern | null,
): RepeatEditorValue => ({
  choice: choiceFromPattern(pattern),
  interval: pattern ? String(pattern.interval) : "1",
  unit: pattern?.unit ?? "days",
  anchor: pattern?.anchor ?? availabilityAnchorDate(weekStart, day) ?? weekStart,
});