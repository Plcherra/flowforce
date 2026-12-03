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
  desktopAnchor?: { left: number; bottom: number } | null;
};

export function MessageMentionPicker({
  open,
  options,
  activeIndex,
  onPick,
  onHover,
  isMobile,
  desktopAnchor,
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
        className="mb-2 max-h-[40dvh] overflow-hidden rounded-lg border border-border bg-background shadow-sm md:hidden"
        data-testid="message-mention-picker-mobile"
      >
        <div className="px-3 pb-2 pt-2">
          <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            {t("messages.mentionSomeone")}
          </p>
          <div className="max-h-[min(32dvh,40%)] overflow-y-auto overscroll-contain">
            {list}
          </div>
        </div>
      </div>
    );
  }

  const anchorLeft = Math.max(0, desktopAnchor?.left ?? 0);
  const anchorTop = desktopAnchor?.bottom ?? 0;

  return (
    <div
      className="absolute z-20 w-64 max-w-[min(16rem,calc(100%-0.5rem))] overflow-hidden rounded-lg border bg-popover shadow-md max-md:hidden"
      data-testid="message-mention-picker-desktop"
      style={{
        left: anchorLeft,
        top: anchorTop,
        transform: "translateY(calc(-100% - 0.25rem))",
      }}
    >
      {list}
    </div>
  );
}