import { TranslatedRecord } from "@/features/i18n/TranslatedRecord";
import { MessageBodyWithMentions } from "@/features/messages/mentions/MessageBodyWithMentions";
import { MENTION_TOKEN_PATTERN } from "@/features/messages/mentions/messageMentions";

import type { MessageTranslation } from "../../messageContent";

export function MessageBody({
  content,
  translation,
  className = "mt-1 text-sm text-foreground",
}: {
  content: string;
  translation: MessageTranslation | null;
  className?: string;
}) {
  const renderedContent = translation?.content ?? content;
  const mentionPattern = new RegExp(MENTION_TOKEN_PATTERN.source, "i");
  const hasMentionTokens = mentionPattern.test(renderedContent);

  if (hasMentionTokens) {
    return (
      <MessageBodyWithMentions content={renderedContent} className={className} />
    );
  }

  return (
    <TranslatedRecord
      sourceLocale={translation?.sourceLocale ?? null}
      fields={[
        {
          id: "content",
          as: "p",
          className,
          original: content,
          translated: renderedContent,
        },
      ]}
    />
  );
}