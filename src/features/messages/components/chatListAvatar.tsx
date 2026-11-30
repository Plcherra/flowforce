import React from "react";
import { Users } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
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
    <Avatar className={cn("h-8 w-8 shrink-0", className)}>
      <AvatarImage src={avatarUrl || undefined} alt="" />
      <AvatarFallback className="rounded-full bg-muted text-xs font-semibold text-foreground">
        {initials}
      </AvatarFallback>
    </Avatar>
  );
}