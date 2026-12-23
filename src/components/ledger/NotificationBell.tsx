import { Link } from "@tanstack/react-router";
import { Bell } from "lucide-react";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useNotifications } from "@/lib/use-notifications";

export function NotificationBell() {
  const { unread, markSeen, partnerName } = useNotifications();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={`Notifications, ${unread.length} unread`}
        className="flex items-center gap-1.5 border border-ink/20 px-3 py-1.5 font-mono text-[10px] text-ink/60 hover:border-oxblood hover:text-oxblood"
      >
        <Bell className="size-3.5" aria-hidden />
        {unread.length > 0 && <span className="text-oxblood">{unread.length}</span>}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64 rounded-none border-ink/15 bg-sheet p-2">
        <DropdownMenuLabel>{unread.length ? "Unread" : "You’re all caught up"}</DropdownMenuLabel>
        {unread.map(({ letter, isNew }) => (
          <DropdownMenuItem key={letter.id} asChild>
            <Link to="/theirs/$id" params={{ id: letter.id }} className="flex-col !items-start">
              <span>{letter.title}</span>
              <span className="text-xs text-ink/50">
                {partnerName} {isNew ? "wrote this" : "revised this"}
              </span>
            </Link>
          </DropdownMenuItem>
        ))}
        {unread.length > 0 && (
          <DropdownMenuItem onSelect={() => markSeen(unread.map((u) => u.letter))}>
            Mark all as read
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
