import React from "react";
import { Users } from "lucide-react";
import { cn } from "@/lib/utils";

export function ChatListAvatar({
  initials,
  avatarUrl,
  group = false,
  className,
}: {
  initials: string;
  avatarUrl?: string | null;
  group?: boolean;
  className?: string;
}) {
  if (group) {
    return (
      <div
        className={cn(
          "flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground",
          className,
        )}
      >
        <Users className="h-3.5 w-3.5" aria-hidden />
      </div>
    );
  }

  return (
    <div
      className={cn(
        "flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full bg-muted",
        className,
      )}
    >
      {avatarUrl ? (
        <img src={avatarUrl} alt="" className="h-full w-full object-cover" />
      ) : (
        <span className="text-xs font-semibold text-foreground">{initials}</span>
      )}
    </div>
  );
}