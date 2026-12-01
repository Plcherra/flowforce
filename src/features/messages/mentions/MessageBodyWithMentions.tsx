import { parseMentionSegments } from "@/features/messages/mentions/messageMentions";
import { cn } from "@/lib/utils";

export function MessageBodyWithMentions({
  content,
  className,
  isOwnBubble = false,
}: {
  content: string;
  className?: string;
  isOwnBubble?: boolean;
}) {
  const segments = parseMentionSegments(content);

  return (
    <p className={cn("mt-1 text-sm text-foreground", className)}>
      {segments.map((segment, index) => {
        if (segment.kind === "text") {
          return (
            <span key={`text-${index}`} className="whitespace-pre-wrap">
              {segment.value}
            </span>
          );
        }
        const next = segments[index + 1];
        const needsGapAfter =
          next?.kind === "text" &&
          next.value.length > 0 &&
          !/^\s/.test(next.value);
        return (
          <span key={`mention-${segment.userId}-${index}`}>
            <span
              className={cn(
                "rounded px-0.5 font-medium",
                isOwnBubble
                  ? "bg-primary-foreground/20 text-primary-foreground underline decoration-primary-foreground/70"
                  : "bg-primary/15 text-primary",
              )}
              data-mention-user-id={segment.userId}
              data-testid="message-mention"
            >
              @{segment.label}
            </span>
            {needsGapAfter ? " " : null}
          </span>
        );
      })}
    </p>
  );
}