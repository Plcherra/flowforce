import { useCallback, useMemo } from "react";
import { useSearchParams } from "@/lib/router-adapter";
import {
  parseTaskGroupByKey,
  type TaskGroupByKey,
} from "@/features/tasks/utils/taskListGroup";

const GROUP_URL_KEY = "taskGroupBy";

export function useTaskGroupBy() {
  const [params, setSearchParams] = useSearchParams();

  const groupBy = useMemo(
    () => parseTaskGroupByKey(params.get(GROUP_URL_KEY)),
    [params],
  );

  const setGroupBy = useCallback(
    (next: TaskGroupByKey) => {
      setSearchParams((previous) => {
        const copy = new URLSearchParams(previous.toString());
        if (next === "status") {
          copy.delete(GROUP_URL_KEY);
        } else {
          copy.set(GROUP_URL_KEY, next);
        }
        return copy;
      });
    },
    [setSearchParams],
  );

  return { groupBy, setGroupBy };
}