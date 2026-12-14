"use client";

import { LogOut } from "lucide-react";
import { useRef } from "react";

import { logout } from "@/app/(auth)/actions";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { firstName } from "@/lib/utils";

export function UserMenu({ email }: { email: string | null }) {
  const label = email ?? "Your account";
  const initial = (email?.[0] ?? "?").toUpperCase();
  const logoutFormRef = useRef<HTMLFormElement>(null);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className="flex items-center gap-2 rounded-full p-0.5 pr-1 text-left transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          aria-label="Account menu"
        >
          <span className="grid h-8 w-8 place-items-center rounded-full bg-accent text-sm font-semibold text-accent-foreground">
            {initial}
          </span>
          <span className="hidden max-w-[160px] truncate text-sm font-medium text-foreground sm:block">
            {firstName(email)}
          </span>
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60">
        <DropdownMenuLabel>Signed in as</DropdownMenuLabel>
        <div className="truncate px-2.5 pb-2 text-sm font-medium text-foreground">
          {label}
        </div>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          onSelect={(event) => {
            event.preventDefault();
            logoutFormRef.current?.requestSubmit();
          }}
          className="text-danger focus:text-danger"
        >
          <LogOut aria-hidden className="h-4 w-4" />
          Sign out
        </DropdownMenuItem>
        <form ref={logoutFormRef} action={logout} className="hidden" />
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
