import { useMemo } from "react";
import { useCan } from "@/hooks/useCan";
import { useProfile } from "@/hooks/useProfile";
import {
  getProductRolePermissions,
  normalizeProductRoleKey,
} from "@/features/roles/constants/productRoles";

/** Owners always send; otherwise resolve `messages.send` with product-role fallback while loading. */
export function useCanSendMessages(): boolean {
  const { profile } = useProfile();
  const { can, isLoading } = useCan();
  return useMemo(() => {
    const roleKey = normalizeProductRoleKey(profile?.role);
    if (roleKey === "owner") {
      return true;
    }
    if (isLoading) {
      if (!roleKey) return false;
      return Boolean(getProductRolePermissions(roleKey)["messages.send"]);
    }
    return can("messages.send");
  }, [can, isLoading, profile?.role]);
}