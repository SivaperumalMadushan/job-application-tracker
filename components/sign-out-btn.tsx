"use client";

import { useRouter } from "next/navigation";
import { DropdownMenuItem } from "./ui/dropdown-menu";
import { signOut } from "@/lib/auth/auth-client";

export default function SignOutButton() {
  const router = useRouter(); // <-- Fixes "Cannot find name 'router'"

  return (
    <DropdownMenuItem
      onClick={async () => {
        const result = await signOut(); // <-- Fixes "Property 'data' does not exist on type 'Element'"
        if (result.data) {
          router.push("/sign-in");
        } else {
          alert("Error signing out");
        }
      }}
    >
      Log Out
    </DropdownMenuItem>
  );
}