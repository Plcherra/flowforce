import { useTranslation } from "react-i18next";
import React, { useEffect, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

interface MessageEditDialogProps {
  open: boolean;
  initialContent: string;
  saving?: boolean;
  onClose: () => void;
  onSave: (content: string) => Promise<void>;
}

export function MessageEditDialog({
  open,
  initialContent,
  saving = false,
  onClose,
  onSave,
}: MessageEditDialogProps) {
  const { t } = useTranslation();
  const [draft, setDraft] = useState(initialContent);

  useEffect(() => {
    if (open) setDraft(initialContent);
  }, [initialContent, open]);

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t("messages.editMessage")}</DialogTitle>
        </DialogHeader>
        <Textarea
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          rows={4}
          aria-label={t("messages.editMessage")}
          className="min-h-[6rem] resize-y"
        />
        <DialogFooter className="gap-2 sm:gap-0">
          <Button type="button" variant="outline" onClick={onClose} disabled={saving}>
            {t("common.cancel")}
          </Button>
          <Button
            type="button"
            disabled={saving || !draft.trim()}
            onClick={() => void onSave(draft.trim())}
          >
            {saving ? t("messages.sending") : t("common.save")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}