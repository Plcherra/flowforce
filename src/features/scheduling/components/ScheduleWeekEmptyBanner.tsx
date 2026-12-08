import { ScheduleEmptyState } from "@/features/scheduling/components/ScheduleEmptyState";
import type { SchedulingPanelId } from "@/features/scheduling/types/panels";

export function ScheduleWeekEmptyBanner({
  hasLocationFilter,
  readOnly,
  boardLocked,
  editsLocked,
  onSuggestFills,
  onOpenPanel,
}: {
  hasLocationFilter: boolean;
  readOnly: boolean;
  boardLocked: boolean;
  editsLocked: boolean;
  onSuggestFills?: () => void;
  onOpenPanel?: (panel: SchedulingPanelId) => void;
}) {
  return (
    <ScheduleEmptyState
      variant="banner"
      view="week"
      hasLocationFilter={hasLocationFilter}
      readOnly={readOnly}
      unavailable={boardLocked}
      onSuggestFills={editsLocked ? undefined : onSuggestFills}
      onOpenAvailability={
        onOpenPanel ? () => onOpenPanel("availability") : undefined
      }
    />
  );
}