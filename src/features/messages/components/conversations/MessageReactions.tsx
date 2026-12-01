import React, {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useState,
} from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Plus } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { logger } from "@/utils/logger";
import { cn } from "@/lib/utils";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useIsMobile } from "@/hooks/use-mobile";

interface Reaction {
  id: string;
  emoji: string;
  user_id: string;
  created_at: string;
}

export interface MessageReactionsHandle {
  openEmojiPicker: () => void;
}

interface MessageReactionsProps {
  messageId: string;
  className?: string;
  /** Hide the add control until hover or focus on the message row (desktop). */
  revealOnInteraction?: boolean;
  /** Hide inline add control (mobile long-press sheet opens picker). */
  hideAddControl?: boolean;
}

const COMMON_EMOJIS = [
  "👍",
  "👎",
  "❤️",
  "😊",
  "😂",
  "😮",
  "😢",
  "😡",
  "🎉",
  "👏",
];

export const MessageReactions = forwardRef<MessageReactionsHandle, MessageReactionsProps>(
  function MessageReactions(
    {
      messageId,
      className = "",
      revealOnInteraction = false,
      hideAddControl = false,
    },
    ref,
  ) {
  const { t } = useTranslation();
  const isMobile = useIsMobile();
  const { user } = useAuth();
  const { toast } = useToast();
  const [reactions, setReactions] = useState<Reaction[]>([]);
  const [loading, setLoading] = useState(false);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);

  useImperativeHandle(ref, () => ({
    openEmojiPicker: () => setShowEmojiPicker(true),
  }));

  const fetchReactions = useCallback(async (targetMessageId: string) => {
    try {
      const { data, error } = await supabase
        .from("message_reactions")
        .select("*")
        .eq("message_id", targetMessageId)
        .order("created_at", { ascending: true });

      if (error) throw error;
      setReactions(data || []);
    } catch (error) {
      logger.error("Error fetching reactions", { error, tags: ["error"] });
    }
  }, []);

  const subscribeToReactions = useCallback(
    (targetMessageId: string) => {
      const channel = supabase
        .channel(`reactions:${targetMessageId}`)
        .on(
          "postgres_changes",
          {
            event: "*",
            schema: "public",
            table: "message_reactions",
            filter: `message_id=eq.${targetMessageId}`,
          },
          () => {
            fetchReactions(targetMessageId);
          },
        )
        .subscribe();

      return () => {
        supabase.removeChannel(channel);
      };
    },
    [fetchReactions],
  );

  useEffect(() => {
    fetchReactions(messageId);
    const unsubscribe = subscribeToReactions(messageId);

    return () => {
      unsubscribe();
    };
  }, [fetchReactions, messageId, subscribeToReactions]);

  const addReaction = async (emoji: string) => {
    if (!user) return;

    // Check if user already reacted with this emoji
    const existingReaction = reactions.find(
      (r) => r.user_id === user.id && r.emoji === emoji,
    );

    if (existingReaction) {
      // Remove reaction if it exists
      await removeReaction(existingReaction.id);
      return;
    }

    setLoading(true);
    try {
      const { error } = await supabase.from("message_reactions").insert({
        message_id: messageId,
        user_id: user.id,
        emoji,
      });

      if (error) throw error;
      setShowEmojiPicker(false);
    } catch (error) {
      logger.error("Error adding reaction", { error, tags: ["error"] });
      toast({
        title: t("common.somethingWentWrong"),
        description: t("messages.reactionFailed"),
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const removeReaction = async (reactionId: string) => {
    try {
      const { error } = await supabase
        .from("message_reactions")
        .delete()
        .eq("id", reactionId);

      if (error) throw error;
    } catch (error) {
      logger.error("Error removing reaction", { error, tags: ["error"] });
      toast({
        title: t("common.somethingWentWrong"),
        description: t("messages.reactionRemoveFailed"),
        variant: "destructive",
      });
    }
  };

  // Group reactions by emoji and count
  const groupedReactions = reactions.reduce(
    (acc, reaction) => {
      const key = reaction.emoji;
      if (!acc[key]) {
        acc[key] = {
          emoji: reaction.emoji,
          count: 0,
          userIds: [],
          hasUserReacted: false,
        };
      }
      acc[key].count++;
      acc[key].userIds.push(reaction.user_id);
      if (reaction.user_id === user?.id) {
        acc[key].hasUserReacted = true;
      }
      return acc;
    },
    {} as Record<
      string,
      {
        emoji: string;
        count: number;
        userIds: string[];
        hasUserReacted: boolean;
      }
    >,
  );

  const reactionEntries = Object.values(groupedReactions);

  const addHiddenUntilInteract =
    revealOnInteraction && !hideAddControl && reactionEntries.length === 0;

  const reactionButton = (reaction: (typeof reactionEntries)[number]) => (
    <Button
      key={reaction.emoji}
      variant={reaction.hasUserReacted ? "secondary" : "outline"}
      size="sm"
      className={`h-6 rounded-full px-2 text-xs ${
        reaction.hasUserReacted
          ? "border-primary/30 bg-primary/20 text-primary"
          : "hover:bg-primary/10"
      }`}
      onClick={() => addReaction(reaction.emoji)}
      disabled={loading}
    >
      <span className="mr-1">{reaction.emoji}</span>
      <span>{reaction.count}</span>
    </Button>
  );

  const emojiPicker = (
    <Popover open={showEmojiPicker} onOpenChange={setShowEmojiPicker}>
      <PopoverTrigger asChild>
        {hideAddControl ? (
          <button type="button" className="sr-only" tabIndex={-1} aria-hidden />
        ) : (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className={cn(
              "h-6 rounded-full px-2 hover:bg-primary/10",
              revealOnInteraction &&
                "opacity-0 transition-opacity group-hover/message:opacity-100 group-focus-within/message:opacity-100",
            )}
            disabled={loading}
            aria-label={t("messages.addEmoji")}
          >
            <Plus className="h-3 w-3" />
          </Button>
        )}
      </PopoverTrigger>
      <PopoverContent className="w-auto p-2" align="start">
        <div className="grid grid-cols-5 gap-1">
          {COMMON_EMOJIS.map((emoji) => (
            <Button
              key={emoji}
              variant="ghost"
              className="h-8 w-8 rounded-lg p-0 hover:bg-primary/10"
              onClick={() => addReaction(emoji)}
            >
              {emoji}
            </Button>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  );

  const body = (
    <div
      className={cn(
        "flex flex-wrap items-center gap-1",
        addHiddenUntilInteract &&
          "opacity-0 transition-opacity group-hover/message:opacity-100 group-focus-within/message:opacity-100",
        className,
      )}
    >
      {reactionEntries.map((reaction) =>
        !isMobile ? (
          <Tooltip key={reaction.emoji}>
            <TooltipTrigger asChild>{reactionButton(reaction)}</TooltipTrigger>
            <TooltipContent side="top" className="text-xs">
              {t("messages.reactionCountHint", { count: reaction.count })}
            </TooltipContent>
          </Tooltip>
        ) : (
          reactionButton(reaction)
        ),
      )}
      {hideAddControl ? (
        emojiPicker
      ) : !isMobile ? (
        <Tooltip>
          <TooltipTrigger asChild>{emojiPicker}</TooltipTrigger>
          <TooltipContent side="top" className="text-xs">
            {t("messages.addEmoji")}
          </TooltipContent>
        </Tooltip>
      ) : (
        emojiPicker
      )}
    </div>
  );

  if (isMobile) return body;

  return <TooltipProvider delayDuration={200}>{body}</TooltipProvider>;
  },
);
