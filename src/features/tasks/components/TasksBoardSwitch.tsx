import { useTranslation } from "react-i18next";

interface TasksBoardSwitchProps {
  mode: "shift" | "all";
  onChange: (mode: "shift" | "all") => void;
}

export function TasksBoardSwitch({ mode, onChange }: TasksBoardSwitchProps) {
  const { t } = useTranslation();
  return (
    <div
      className="inline-flex w-full max-w-md rounded-lg border border-border bg-muted p-1 sm:w-auto"
      role="group"
      data-testid="tasks-board-switch"
    >
      {(["shift", "all"] as const).map((value) => {
        const active = mode === value;
        return (
          <button
            key={value}
            type="button"
            data-testid={value === "shift" ? "tasks-mode-shift" : "tasks-mode-all"}
            aria-pressed={active}
            className={`min-h-9 flex-1 rounded-md px-3 text-sm font-medium transition-colors sm:flex-none sm:px-4 ${
              active
                ? "bg-foreground text-background shadow-sm"
                : "text-muted-foreground hover:bg-muted/80 hover:text-foreground"
            }`}
            onClick={() => onChange(value)}
          >
            {value === "shift" ? t("tasks.myShift") : t("tasks.allTasks")}
          </button>
        );
      })}
    </div>
  );
}