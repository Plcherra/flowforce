import { useTranslation } from "react-i18next";
import { cn } from "@/lib/utils";
import type { MentionMemberOption } from "@/features/messages/mentions/messageMentions";

type MessageMentionPickerProps = {
  open: boolean;
  options: MentionMemberOption[];
  activeIndex: number;
  onPick: (member: MentionMemberOption) => void;
  onHover: (index: number) => void;
  isMobile: boolean;
};

export function MessageMentionPicker({
  open,
  options,
  activeIndex,
  onPick,
  onHover,
  isMobile,
}: MessageMentionPickerProps) {
  const { t } = useTranslation();

  if (!open || options.length === 0) {
    return null;
  }

  const list = (
  <ul
    role="listbox"
    aria-label={t("messages.mentionPickerLabel")}
    data-testid="message-mention-picker"
    className="max-h-48 overflow-y-auto py-1"
  >
    {options.map((option, index) => (
      <li key={option.userId} role="presentation">
        <button
          type="button"
          role="option"
          aria-selected={index === activeIndex}
          className={cn(
            "flex w-full items-center px-3 py-2 text-left text-sm",
            index === activeIndex ? "bg-muted" : "hover:bg-muted/80",
          )}
          onMouseEnter={() => onHover(index)}
          onMouseDown={(event) => {
            event.preventDefault();
            onPick(option);
          }}
        >
          <span className="truncate font-medium">{option.label}</span>
        </button>
      </li>
    ))}
  </ul>
);

  if (isMobile) {
    return (
      <div
        className="fixed inset-x-0 bottom-0 z-50 border-t bg-background shadow-lg md:hidden"
        data-testid="message-mention-picker-mobile"
      >
        <div className="px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-2">
          <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            {t("messages.mentionSomeone")}
          </p>
          {list}
        </div>
      </div>
    );
  }

  return (
    <div
      className="absolute bottom-full left-0 z-20 mb-1 w-64 overflow-hidden rounded-lg border bg-popover shadow-md max-md:hidden"
      data-testid="message-mention-picker-desktop"
    >
      {list}
    </div>
  );
}