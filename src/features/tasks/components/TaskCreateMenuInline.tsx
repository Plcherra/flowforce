import { useTranslation } from "react-i18next";
import { useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

interface TaskCreateMenuInlineProps {
  onCreateCustom: () => void;
}

export function TaskCreateMenuInline({
  onCreateCustom,
}: TaskCreateMenuInlineProps) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          size="sm"
          className="h-9 gap-1.5"
          aria-label={t("tasks.create")}
          data-testid="tasks-create-button"
        >
          <Plus className="h-4 w-4" />
          {t("tasks.addTask")}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-56 p-2" data-testid="tasks-create-menu">
        <button
          type="button"
          className="w-full rounded-md px-3 py-2 text-left text-sm hover:bg-muted"
          onClick={() => {
            setOpen(false);
            onCreateCustom();
          }}
        >
          {t("tasks.newCustomTask")}
        </button>
      </PopoverContent>
    </Popover>
  );
}