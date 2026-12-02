"use client";

import { useStore } from "@/lib/store";
import { SignInLink } from "./account-form";
import { BUY_BUTTON, Tray } from "./ui";

export function CreateAccess({ next, children }: { next: string; children: React.ReactNode }) {
  const { ready, account, error } = useStore();
  if (!ready) return <p role="status" className="text-sm text-ink-2">Loading your account…</p>;
  if (error) return <p role="alert" className="text-sm text-down">{error}</p>;
  if (account) return children;
  return <Tray className="max-w-xl">
    <div className="p-5">
      <h2 className="text-lg font-semibold">Sign in to build and publish</h2>
      <p className="my-3 text-sm text-ink-2">Your account owns the indexes you publish and receives their creator fees.</p>
      <SignInLink next={next} register className={`${BUY_BUTTON} grid place-items-center`}>Sign in or create an account</SignInLink>
    </div>
  </Tray>;
}
