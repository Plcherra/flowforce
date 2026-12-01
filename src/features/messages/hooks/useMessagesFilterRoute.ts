import { useCallback, useEffect, useMemo } from "react";
import { useLocation, useNavigate, useParams } from "@/lib/router-adapter";

export type MessagesFilterType = "all" | "unread" | "teams";

function normalizeFilter(value?: string | null): MessagesFilterType | null {
  if (!value) return null;
  const normalized = value.toLowerCase();
  switch (normalized) {
    case "all":
    case "unread":
    case "teams":
      return normalized as MessagesFilterType;
    default:
      return null;
  }
}

export function useMessagesFilterRoute(): {
  activeFilter: MessagesFilterType;
  navigateToFilter: (value: MessagesFilterType) => void;
  locationSearch: string;
} {
  const navigate = useNavigate();
  const location = useLocation();
  const params = useParams<{ filter?: string }>();

  const routeFilter = useMemo(
    () => normalizeFilter(params.filter),
    [params.filter],
  );

  const queryFilter = useMemo(
    () => normalizeFilter(new URLSearchParams(location.search).get("filter")),
    [location.search],
  );

  const activeFilter = routeFilter ?? queryFilter ?? "all";

  useEffect(() => {
    const basePath = "/app/messages";
    const currentPath = location.pathname.replace(/\/+$/, "") || "/";

    if (params.filter && !routeFilter) {
      if (currentPath !== basePath) {
        navigate(basePath, { replace: true });
      }
      return;
    }

    if (!params.filter && queryFilter && queryFilter !== "all") {
      const target = `${basePath}/${queryFilter}`;
      if (currentPath !== target) {
        navigate(target, { replace: true });
      }
    }
  }, [location.pathname, navigate, params.filter, routeFilter, queryFilter]);

  const navigateToFilter = useCallback(
    (value: MessagesFilterType): void => {
      const basePath = "/app/messages";
      const target = value === "all" ? basePath : `${basePath}/${value}`;
      if (location.pathname !== target) {
        navigate(target, { replace: true });
      }
    },
    [location.pathname, navigate],
  );

  return { activeFilter, navigateToFilter, locationSearch: location.search };
}