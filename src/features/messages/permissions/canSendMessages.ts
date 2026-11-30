import { useMemo } from "react";
import { useCan } from "@/hooks/useCan";
import { useProfile } from "@/hooks/useProfile";
import { useUserPermissionOverrides } from "@/hooks/useUserPermissions";
import {
  getProductRolePermissions,
  normalizeProductRoleKey,
} from "@/features/roles/constants/productRoles";

/** Owners always send unless explicitly denied; otherwise resolve `messages.send`. */
export function useCanSendMessages(): boolean {
  const { profile } = useProfile();
  const { can, isLoading } = useCan();
  const { data: overrides } = useUserPermissionOverrides(profile?.id ?? null);
  return useMemo(() => {
    const sendDenied = overrides?.some(
      (override) =>
        override.permission_key === "messages.send" &&
        override.permission_value === "deny",
    );
    if (sendDenied) {
      return false;
    }
    const roleKey = normalizeProductRoleKey(profile?.role);
    if (roleKey === "owner") {
      return true;
    }
    if (isLoading) {
      if (!roleKey) return false;
      return Boolean(getProductRolePermissions(roleKey)["messages.send"]);
    }
    return can("messages.send");
  }, [can, isLoading, overrides, profile?.role]);
}