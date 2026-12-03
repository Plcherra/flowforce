import { useCallback, useMemo, useState } from "react";
import type { ChannelMemberRecord } from "@/features/messages/channelScope";
import {
  applyMentionSelection,
  detectActiveMentionQuery,
  filterMentionOptions,
  memberMentionOptions,
  type MentionMemberOption,
} from "@/features/messages/mentions/messageMentions";

export function useMentionComposer(
  members: ChannelMemberRecord[],
  currentUserId: string | null | undefined,
  memberFallbackLabel: string,
) {
  const [caretIndex, setCaretIndex] = useState(0);
  const [activeIndex, setActiveIndex] = useState(0);

  const options = useMemo(
    () => memberMentionOptions(members, currentUserId, memberFallbackLabel),
    [currentUserId, memberFallbackLabel, members],
  );

  const resolveMentionState = useCallback(
    (content: string, nextCaret: number) => {
      const queryState = detectActiveMentionQuery(content, nextCaret);
      if (!queryState) {
        return {
          open: false,
          options: [] as MentionMemberOption[],
          query: "",
          start: 0,
        };
      }
      const filtered = filterMentionOptions(options, queryState.query);
      return {
        open: true,
        options: filtered,
        query: queryState.query,
        start: queryState.start,
      };
    },
    [options],
  );

  const pickMention = useCallback(
    (
      content: string,
      member: MentionMemberOption,
      mentionStart: number,
      nextCaret: number,
    ) => {
      const result = applyMentionSelection(content, mentionStart, nextCaret, member);
      setCaretIndex(result.nextCaret);
      setActiveIndex(0);
      return result;
    },
    [],
  );

  return {
    caretIndex,
    setCaretIndex,
    activeIndex,
    setActiveIndex,
    resolveMentionState,
    pickMention,
  };
}