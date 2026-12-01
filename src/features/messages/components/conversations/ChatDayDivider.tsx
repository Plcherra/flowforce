import React from "react";

interface ChatDayDividerProps {
  label: string;
}

export function ChatDayDivider({ label }: ChatDayDividerProps) {
  if (!label) return null;
  return (
    <div
      className="my-3 flex items-center gap-3 px-1"
      data-testid="chat-day-divider"
      role="separator"
      aria-label={label}
    >
      <div className="h-px min-w-0 flex-1 bg-border" aria-hidden />
      <span className="shrink-0 text-xs font-medium text-muted-foreground">{label}</span>
      <div className="h-px min-w-0 flex-1 bg-border" aria-hidden />
    </div>
  );
}