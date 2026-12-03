import { useTranslation } from "react-i18next";
import React, { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import type { ChecklistSlot } from "@/features/forms/utils/checklistForms";
import type { StoreStation } from "@/features/tasks/utils/shiftWeekdayTask";
import {
  shiftTaskMarkDoneAllowed,
  type AssembledShift,
  type MyShiftListView,
  type MyShiftShiftCard,
} from "@/features/tasks/utils/myShiftView";
import { formatClock } from "@/features/forms/utils/formDayWindow";
import { formatTaskWindow } from "@/features/tasks/utils/taskSchedule";
import { highlight } from "@/components/ui/highlight";

const SLOT_KEYS: Record<ChecklistSlot, string> = {
  opening: "tasks.openingList",
  daily: "tasks.daily",
  closing: "tasks.closingList",
};

const STATION_KEYS: Record<StoreStation, string> = {
  front_of_house: "tasks.frontOfHouse",
  back_of_house: "tasks.backOfHouse",
};

interface MyShiftTasksProps {
  board: AssembledShift | { kind: "loading" } | { kind: "error" };
  onOpenList: (formId: string) => void;
  onToggleItem?: (formId: string, itemId: string, done: boolean) => void;
  onSaveClosingNote?: (formId: string, note: string) => void;
  onFillForm?: (formId: string) => void;
  onCompleteTask?: (taskId: string) => void;
}

export function MyShiftTasks({
  board,
  onOpenList,
  onToggleItem,
  onSaveClosingNote,
  onFillForm,
  onCompleteTask,
}: MyShiftTasksProps) {
  const { t, i18n } = useTranslation();

  if (board.kind === "loading") {
    return (
      <p className="text-sm text-muted-foreground" data-testid="my-shift-loading">
        {t("tasks.loadingShift")}
      </p>
    );
  }
  if (board.kind === "error") {
    return (
      <p className="text-sm text-destructive" data-testid="my-shift-error">
        {t("tasks.unableToLoadShift")}
      </p>
    );
  }
  if (board.kind === "empty") {
    return (
      <p className="text-sm text-muted-foreground" data-testid="my-shift-empty">
        {t("tasks.noShiftToday")}
      </p>
    );
  }
  if (board.kind === "unmapped") {
    return (
      <p className="text-sm text-muted-foreground" data-testid="my-shift-unmapped">
        {t("tasks.shiftHasNoLists")}
      </p>
    );
  }

  const areaLabel =
    board.view.area === "cashier"
      ? t("tasks.areaCashier")
      : board.view.area === "supervisor"
        ? t("tasks.areaSupervisor")
        : null;

  return (
    <section
      className="space-y-2 rounded-lg border border-border bg-card px-3 py-2"
      data-testid="my-shift-tasks"
    >
      <div className="space-y-1">
        <h2 className="text-lg font-semibold">{areaLabel ?? board.shiftTitle}</h2>
        {areaLabel ? (
          <p className="text-sm text-muted-foreground">{board.shiftTitle}</p>
        ) : null}
      </div>
      {board.view.shiftTasks.map((task) => (
        <ShiftTaskCard
          key={task.id}
          task={task}
          onFillForm={onFillForm}
          onCompleteTask={onCompleteTask}
        />
      ))}
      {board.view.lists.map((list) => (
        <ShiftList
          key={list.slot}
          list={list}
          onOpenList={onOpenList}
          onToggleItem={onToggleItem}
          onSaveClosingNote={onSaveClosingNote}
        />
      ))}
      {(board.view.roleLists ?? []).map((list) => (
        <div
          key={list.formId}
          className={`space-y-2 rounded-xl border p-3 ${highlight.primary}`}
          data-testid={`my-shift-role-list-${list.formId}`}
        >
          <h3 className="text-sm font-semibold">{list.title || t("tasks.listsForThisRole")}</h3>
          {list.phase === "due" && list.dueTime ? (
            <p className="text-sm text-muted-foreground">
              {t("forms.roleListDue", { time: formatClock(list.dueTime, i18n.language) })}
            </p>
          ) : null}
          {list.items.length > 0 ? (
            <ul className="space-y-1">
              {list.items.map((item) => (
                <li key={item.id} className="text-sm">
                  {item.label}
                </li>
              ))}
            </ul>
          ) : null}
          <Button
            type="button"
            variant="outline"
            className="min-h-11 w-full"
            data-testid={`my-shift-role-open-${list.formId}`}
            onClick={() => onOpenList(list.formId)}
          >
            {t("tasks.openList")}
          </Button>
        </div>
      ))}
      {board.view.weekdayTasks.length > 0 ? (
        <div
          className={`space-y-2 rounded-xl border p-3 ${highlight.primary}`}
          data-testid="my-shift-weekday-tasks"
        >
          <h3 className="text-sm font-semibold">{t("tasks.weekdayTasks")}</h3>
          <ul className="space-y-2">
            {board.view.weekdayTasks.map((task) => (
              <li key={task.id} className="space-y-1">
                <p className="text-sm font-medium">{task.title}</p>
                <p className="text-sm text-muted-foreground">
                  {task.stations.map((station) => t(STATION_KEYS[station])).join(" · ")}
                </p>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </section>
  );
}

function ShiftList({
  list,
  onOpenList,
  onToggleItem,
  onSaveClosingNote,
}: {
  list: MyShiftListView;
  onOpenList: (formId: string) => void;
  onToggleItem?: (formId: string, itemId: string, done: boolean) => void;
  onSaveClosingNote?: (formId: string, note: string) => void;
}) {
  const { t } = useTranslation();
  const [note, setNote] = useState(list.savedNote);
  useEffect(() => {
    setNote(list.savedNote);
  }, [list.savedNote]);
  return (
    <div
      className={`space-y-2 rounded-xl border p-3 ${highlight.accent}`}
      data-testid={`my-shift-list-${list.slot}`}
    >
      <h3 className="text-sm font-semibold">{t(SLOT_KEYS[list.slot])}</h3>
      {list.notes.length > 0 ? (
        <div
          className="space-y-1 rounded-lg border border-border bg-muted/40 p-3"
          data-testid="my-shift-opening-notes"
        >
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            {t("tasks.fromLastClose")}
          </p>
          {list.notes.map((note) => (
            <p key={note} className="text-sm">
              {note}
            </p>
          ))}
        </div>
      ) : null}
      {list.formId ? (
        <p className="text-sm">{list.title}</p>
      ) : (
        <p className="text-sm text-muted-foreground">{t("tasks.noListAttached")}</p>
      )}
      {list.items.length > 0 ? (
        <ul className="space-y-1">
          {list.items.map((item) => (
            <li key={item.id}>
              <label className="flex min-h-11 items-center gap-3 text-sm">
                <Checkbox
                  checked={item.done}
                  data-testid={`my-shift-item-${item.id}`}
                  onCheckedChange={(value) => {
                    if (!list.formId || !onToggleItem) return;
                    onToggleItem(list.formId, item.id, value === true);
                  }}
                />
                <span>{item.label}</span>
              </label>
            </li>
          ))}
        </ul>
      ) : null}
      {list.slot === "closing" && list.formId ? (
        <div className="space-y-2">
          <label className="space-y-1" htmlFor="my-shift-closing-note">
            <span className="text-sm font-medium">{t("tasks.noteForNextOpener")}</span>
            <Textarea
              id="my-shift-closing-note"
              data-testid="my-shift-closing-note"
              value={note}
              rows={3}
              placeholder={t("tasks.notePlaceholder")}
              onChange={(event) => setNote(event.target.value)}
            />
          </label>
          <Button
            type="button"
            variant="outline"
            className="min-h-11 w-full"
            data-testid="my-shift-save-note"
            onClick={() => onSaveClosingNote?.(list.formId ?? "", note)}
          >
            {t("tasks.saveNote")}
          </Button>
        </div>
      ) : null}
      <Button
        type="button"
        variant="outline"
        className="min-h-11 w-full"
        disabled={!list.formId}
        data-testid={`my-shift-open-${list.slot}`}
        onClick={() => {
          if (list.formId) onOpenList(list.formId);
        }}
      >
        {t("tasks.openList")}
      </Button>
    </div>
  );
}

function ShiftTaskCard({
  task,
  onFillForm,
  onCompleteTask,
}: {
  task: MyShiftShiftCard;
  onFillForm?: (formId: string) => void;
  onCompleteTask?: (taskId: string) => void;
}) {
  const { t, i18n } = useTranslation();
  const windowLabel = formatTaskWindow(
    task.startsAt,
    task.endsAt,
    i18n.resolvedLanguage || i18n.language,
  );
  const cancelled = task.status === "cancelled";
  const canMarkDone = shiftTaskMarkDoneAllowed(task.status);
  return (
    <article
      className="flex min-h-11 flex-wrap items-center gap-2 border-b border-border py-2"
      data-testid={`my-shift-task-${task.id}`}
    >
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium">{task.title}</p>
        <p className="text-xs text-muted-foreground">
          {t("people.selectedCount", { count: task.assigneeCount })}
          {windowLabel
            ? " " + t("literals.text34", { windowLabel: windowLabel })
            : ""}
        </p>
      </div>
      {canMarkDone ? (
        <Button
          type="button"
          size="sm"
          className="h-8 shrink-0"
          data-testid={`my-shift-task-done-${task.id}`}
          onClick={() => onCompleteTask?.(task.id)}
        >
          {t("tasks.markDone")}
        </Button>
      ) : (
        <span
          className="text-xs text-muted-foreground"
          data-testid={`my-shift-task-closed-${task.id}`}
        >
          {cancelled ? t("tasks.statusCancelled") : t("tasks.statusDone")}
        </span>
      )}
      {task.formId ? (
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-8 shrink-0"
          data-testid={`my-shift-task-fill-${task.id}`}
          onClick={() => onFillForm?.(task.formId ?? "")}
        >
          {t("tasks.fillAndSend")}
        </Button>
      ) : null}
    </article>
  );
}
