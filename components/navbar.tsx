"use client";

import { Briefcase, LayoutDashboard } from "lucide-react";
import Link from "next/link";
import { Button } from "./ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "./ui/dropdown-menu";
import { Avatar, AvatarFallback } from "./ui/avatar";
import SignOutButton from "./sign-out-btn";
import { useSession } from "@/lib/auth/auth-client";

export default function Navbar() {
  const { data: session } = useSession();

  return (
    <nav className="sticky top-0 z-40 border-b border-blue-200/80 bg-white/95 backdrop-blur-md shadow-sm">
      <div className="container mx-auto flex h-20 items-center justify-between px-6">
        <Link href="/" className="group flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white shadow-md shadow-blue-500/25 transition-transform duration-200 group-hover:scale-105">
            <Briefcase className="h-6 w-6 stroke-[2.25]" />
          </div>
          <span
            style={{ fontFamily: "var(--font-display), sans-serif" }}
            className="bg-gradient-to-r from-slate-900 via-blue-900 to-indigo-900 bg-clip-text text-2xl font-bold tracking-tight text-transparent"
          >
            Job Tracker
          </span>
        </Link>

        <div className="flex items-center gap-4">
          {session?.user ? (
            <>
              <Link href="/dashboard">
                <Button
                  variant="ghost"
                  className="h-11 gap-2 rounded-xl border border-blue-200/70 bg-blue-50/70 px-5 text-base font-bold text-blue-900 transition-all hover:border-blue-300 hover:bg-blue-100/80 hover:text-blue-950"
                >
                  <LayoutDashboard className="h-5 w-5 text-blue-600 stroke-[2.25]" />
                  Dashboard
                </Button>
              </Link>

              <DropdownMenu>
                <DropdownMenuTrigger
                  render={
                    <Button
                      variant="ghost"
                      className="relative h-11 w-11 rounded-full p-0 ring-2 ring-blue-200 transition-all hover:ring-4 hover:ring-blue-300/80"
                    />
                  }
                >
                  <Avatar className="h-11 w-11">
                    <AvatarFallback className="bg-gradient-to-br from-blue-600 to-indigo-600 text-base font-extrabold text-white">
                      {session.user.name?.[0]?.toUpperCase() || "U"}
                    </AvatarFallback>
                  </Avatar>
                  <span className="absolute right-0 bottom-0 h-3 w-3 rounded-full border-2 border-white bg-emerald-500" />
                </DropdownMenuTrigger>

                <DropdownMenuContent className="w-60 rounded-xl p-1.5" align="end">
                  <DropdownMenuGroup>
                    <DropdownMenuLabel className="font-normal">
                      <div className="py-0.5">
                        <p className="text-sm font-bold text-slate-900">
                          {session.user.name}
                        </p>
                        <p className="text-xs font-medium text-muted-foreground">
                          {session.user.email}
                        </p>
                      </div>
                    </DropdownMenuLabel>
                  </DropdownMenuGroup>
                  <DropdownMenuSeparator />
                  <SignOutButton />
                </DropdownMenuContent>
              </DropdownMenu>
            </>
          ) : (
            <>
              <Link href="/sign-in">
                <Button
                  variant="ghost"
                  className="h-11 rounded-xl px-5 text-base font-bold text-slate-700 hover:bg-blue-50 hover:text-slate-950"
                >
                  Log In
                </Button>
              </Link>
              <Link href="/sign-up">
                <Button className="h-11 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-6 text-base font-bold text-white shadow-md shadow-blue-500/20 hover:from-blue-700 hover:to-indigo-700">
                  Start for free
                </Button>
              </Link>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}