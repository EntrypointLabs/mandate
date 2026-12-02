"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { useStore } from "@/lib/store";
import { BUY_BUTTON, Pills, Tray } from "./ui";

export function SignInLink({ next, register, children = "Sign in to continue", className = "" }: {
  next: string; register?: boolean; children?: React.ReactNode; className?: string;
}) {
  return <Link href={`/account?next=${encodeURIComponent(next)}${register ? "&mode=register" : ""}`} className={className}>{children}</Link>;
}

export function AccountForm({ next, startRegister }: { next: string; startRegister: boolean }) {
  const router = useRouter();
  const transact = useStore((state) => state.transact);
  const account = useStore((state) => state.account);
  const [mode, setMode] = useState<"login" | "register">(startRegister ? "register" : "login");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true);
    setError("");
    try {
      await transact({ ...fields, action: mode });
      router.replace(next);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="mx-auto max-w-[440px] pt-10 sm:pt-16">
      <h1 className="text-3xl font-semibold tracking-tight">{account ? "Your account" : mode === "login" ? "Sign in to Mandate" : "Create your account"}</h1>
      <p className="mb-5 mt-2 text-sm leading-relaxed text-ink-2">Each demo account starts with $10,000 in buying power.</p>
      {account ? (
        <Tray>
          <div className="p-5">
            <p className="font-semibold">@{account.handle}</p>
            <p className="text-sm text-ink-2">{account.email}</p>
            <Link href={next} className={`${BUY_BUTTON} mt-4 grid place-items-center`}>Continue</Link>
            <button type="button" disabled={busy} onClick={async () => {
              setBusy(true); setError("");
              try { await transact({ action: "logout" }); router.replace("/"); }
              catch (cause) { setError(cause instanceof Error ? cause.message : "Try again."); }
              finally { setBusy(false); }
            }} className="mt-4 w-full text-sm font-semibold underline underline-offset-4">Sign out</button>
          </div>
        </Tray>
      ) : (
        <Tray>
          <form className="space-y-4 p-5" onSubmit={submit}>
            <Pills options={[{ value: "login", label: "Sign in" }, { value: "register", label: "Create account" }]}
              value={mode} onChange={(value) => { setMode(value); setError(""); }} />
            {mode === "register" && <Field label="Username" name="handle" autoComplete="username" maxLength={20} minLength={3} pattern="[A-Za-z0-9_]{3,20}" />}
            <Field label="Email" name="email" type="email" autoComplete="email" maxLength={254} />
            <Field label="Password" name="password" type="password" autoComplete={mode === "login" ? "current-password" : "new-password"} minLength={8} maxLength={128} />
            {mode === "register" && <p className="text-xs text-ink-2">Your username appears on indexes you publish and to creators of indexes you buy.</p>}
            <button type="submit" disabled={busy} className={BUY_BUTTON}>{busy ? "One moment…" : mode === "login" ? "Sign in" : "Create account"}</button>
          </form>
        </Tray>
      )}
      {error && <p role="alert" className="mt-3 text-sm text-down">{error}</p>}
    </section>
  );
}

function Field({ label, ...attributes }: React.InputHTMLAttributes<HTMLInputElement> & { label: string }) {
  return <label className="block text-sm font-medium">
    {label}
    <input {...attributes} required className="mt-1 h-11 w-full rounded-xl border border-line px-3" />
  </label>;
}
