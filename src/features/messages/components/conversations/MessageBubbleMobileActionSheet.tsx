import { useTranslation } from "react-i18next";
import React from "react";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { MessageSquare, Pencil, Smile, Trash2 } from "lucide-react";

interface MessageBubbleMobileActionSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  canEdit: boolean;
  canDelete: boolean;
  canThread: boolean;
  onEdit: () => void;
  onDelete: () => void;
  onThread: () => void;
  onAddReaction: () => void;
}

export function MessageBubbleMobileActionSheet({
  open,
  onOpenChange,
  canEdit,
  canDelete,
  canThread,
  onEdit,
  onDelete,
  onThread,
  onAddReaction,
}: MessageBubbleMobileActionSheetProps) {
  const { t } = useTranslation();

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="bottom"
        className="rounded-t-2xl px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-4"
      >
        <SheetHeader className="pb-2 text-left">
          <SheetTitle className="text-sm font-semibold">
            {t("messages.messageActions")}
          </SheetTitle>
        </SheetHeader>
        <div className="flex flex-col gap-1">
          <Button
            type="button"
            variant="ghost"
            className="h-11 justify-start gap-3"
            onClick={() => {
              onAddReaction();
              onOpenChange(false);
            }}
          >
            <Smile className="h-4 w-4" aria-hidden />
            {t("messages.addEmoji")}
          </Button>
          {canThread ? (
            <Button
              type="button"
              variant="ghost"
              className="h-11 justify-start gap-3"
              data-testid="chat-thread-reply"
              onClick={() => {
                onThread();
                onOpenChange(false);
              }}
            >
              <MessageSquare className="h-4 w-4" aria-hidden />
              {t("messages.thread")}
            </Button>
          ) : null}
          {canEdit ? (
            <Button
              type="button"
              variant="ghost"
              className="h-11 justify-start gap-3"
              data-testid="chat-edit"
              onClick={() => {
                onEdit();
                onOpenChange(false);
              }}
            >
              <Pencil className="h-4 w-4" aria-hidden />
              {t("messages.editMessage")}
            </Button>
          ) : null}
          {canDelete ? (
            <Button
              type="button"
              variant="ghost"
              className="h-11 justify-start gap-3 text-destructive hover:text-destructive"
              data-testid="chat-delete"
              onClick={() => {
                onDelete();
                onOpenChange(false);
              }}
            >
              <Trash2 className="h-4 w-4" aria-hidden />
              {t("messages.deleteMessage")}
            </Button>
          ) : null}
        </div>
      </SheetContent>
    </Sheet>
  );
}