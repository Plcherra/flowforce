import { parseMentionSegments } from "@/features/messages/mentions/messageMentions";
import { cn } from "@/lib/utils";

export function MessageBodyWithMentions({
  content,
  className,
}: {
  content: string;
  className?: string;
}) {
  const segments = parseMentionSegments(content);

  return (
    <p className={cn("mt-1 text-sm text-foreground", className)}>
      {segments.map((segment, index) => {
        if (segment.kind === "text") {
          return <span key={`text-${index}`}>{segment.value}</span>;
        }
        return (
          <span
            key={`mention-${segment.userId}-${index}`}
            className="rounded bg-primary/15 px-0.5 font-medium text-primary"
            data-mention-user-id={segment.userId}
            data-testid="message-mention"
          >
            @{segment.label}
          </span>
        );
      })}
    </p>
  );
}