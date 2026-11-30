import { useTranslation } from "react-i18next";
import React from "react";
import { Button } from "@/components/ui/button";
import { File, Image as ImageIcon, X } from "lucide-react";
import type { MessageAttachment } from "@/types/messages";
import { cn } from "@/lib/utils";

function formatFileSize(bytes: number) {
  if (bytes === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB"];
  const i = Math.min(Math.floor(Math.log(bytes) / Math.log(k)), sizes.length - 1);
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
}

interface ComposerAttachmentPreviewProps {
  attachments: MessageAttachment[];
  onRemove: (attachment: MessageAttachment) => void;
}

export function ComposerAttachmentPreview({
  attachments,
  onRemove,
}: ComposerAttachmentPreviewProps) {
  const { t } = useTranslation();
  if (attachments.length === 0) return null;

  return (
    <ul
      className="flex flex-wrap gap-2"
      data-testid="composer-attachment-preview"
      aria-label={t("messages.attachFile")}
    >
      {attachments.map((attachment) => {
        const isImage = attachment.type.startsWith("image/");
        const objectUrl =
          isImage && attachment.url
            ? attachment.url
            : isImage && attachment.localPreviewUrl
              ? attachment.localPreviewUrl
              : null;

        return (
          <li
            key={attachment.id}
            className="relative flex max-w-[8.5rem] flex-col gap-1 rounded-lg border bg-muted/40 p-1.5"
          >
            <div
              className={cn(
                "flex h-16 w-full items-center justify-center overflow-hidden rounded-md bg-background",
                objectUrl ? "p-0" : "px-2",
              )}
            >
              {objectUrl ? (
                <img
                  src={objectUrl}
                  alt=""
                  className="h-full w-full object-cover"
                />
              ) : isImage ? (
                <ImageIcon className="h-6 w-6 text-muted-foreground" aria-hidden />
              ) : (
                <File className="h-6 w-6 text-muted-foreground" aria-hidden />
              )}
            </div>
            <p className="truncate text-[10px] font-medium leading-tight">
              {attachment.name}
            </p>
            <p className="text-[10px] text-muted-foreground">
              {formatFileSize(attachment.size)}
            </p>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="absolute right-0.5 top-0.5 h-6 w-6 bg-background/80"
              aria-label={t("messages.fileRemoved")}
              onClick={() => onRemove(attachment)}
            >
              <X className="h-3.5 w-3.5" />
            </Button>
          </li>
        );
      })}
    </ul>
  );
}