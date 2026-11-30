import { useMemo } from "react";
import type { useProfile } from "@/hooks/useProfile";

type ProfileDetails = ReturnType<typeof useProfile>["profile"];

export function useMessageViewerIds(
  user: { id: string } | null,
  profile: ProfileDetails,
): string[] {
  return useMemo(() => {
    const ids = new Set<string>();
    if (user?.id) ids.add(user.id);
    if (profile?.id) ids.add(profile.id);
    const profileUserId =
      profile && "userId" in profile && typeof profile.userId === "string"
        ? profile.userId
        : null;
    if (profileUserId) ids.add(profileUserId);
    return [...ids];
  }, [profile, user?.id]);
}