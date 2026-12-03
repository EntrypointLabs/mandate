"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { useStore } from "@/lib/store";
import { AuthError, AuthField, AuthLegal, AuthShell, SignedIn, exitFor } from "./auth-shell";

export function SignInLink({ next, register, children = "Sign in to continue", className = "" }: {
  next: string; register?: boolean; children?: React.ReactNode; className?: string;
}) {
  return <Link href={`/account?next=${encodeURIComponent(next)}${register ? "&mode=register" : ""}`} className={className}>{children}</Link>;
}

/** Password accounts for deployments without a sign-in provider. */
export function AccountForm({ next, startRegister }: { next: string; startRegister: boolean }) {
  const router = useRouter();
  const transact = useStore((state) => state.transact);
  const account = useStore((state) => state.account);
  const ready = useStore((state) => state.ready);
  const [mode, setMode] = useState<"login" | "register">(startRegister ? "register" : "login");
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function run(action: () => Promise<void>) {
    if (busy) return;
    setBusy(true);
    setError("");
    try { await action(); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Something went wrong. Try again."); }
    finally { setBusy(false); }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = Object.fromEntries(new FormData(event.currentTarget));
    void run(async () => {
      await transact({ ...fields, action: mode });
      router.replace(next);
    });
  }

  const register = mode === "register";
  return (
    <AuthShell next={next} busy={busy} onBack={() => router.replace(exitFor(next))}>
      {account ? (
        <>
          <SignedIn handle={account.handle} email={account.email} next={next} busy={busy}
            onSignOut={() => void run(async () => { await transact({ action: "logout" }); router.replace("/explore"); })} />
          <AuthError>{error}</AuthError>
        </>
      ) : (
        <>
          <h1>{register ? "Create your account." : "Welcome back."}</h1>
          <p className="auth-subtitle">
            {register ? "Demo accounts start with $10,000 in buying power." : "Log in to pick up where you left off."}
          </p>
          <form onSubmit={submit} className="auth-form">
            {register && <AuthField label="Username" name="handle" autoComplete="username" required autoFocus
              minLength={3} maxLength={20} pattern="[A-Za-z0-9_]{3,20}" placeholder="yourname"
              hint="Shown on indexes you publish. Letters, numbers and underscores." />}
            <AuthField label="Email" name="email" type="email" autoComplete="email" required maxLength={254}
              autoFocus={!register} value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" />
            <AuthField key={mode} label="Password" name="password" type="password" required minLength={8} maxLength={128}
              autoComplete={register ? "new-password" : "current-password"} hint={register ? "At least 8 characters." : undefined} />
            <AuthError>{error}</AuthError>
            <button type="submit" className="auth-primary" disabled={busy || !ready}>
              {busy ? "One moment…" : register ? "Create account" : "Log in"}
            </button>
          </form>
          <button type="button" className="auth-secondary auth-switch" onClick={() => { setError(""); setMode(register ? "login" : "register"); }}>
            {register ? "Already have an account? Log in" : "No account? Create one"}
          </button>
          {register && <AuthLegal />}
          <p className="auth-footnote">This is a demo. Balances and orders are simulated.</p>
        </>
      )}
    </AuthShell>
  );
}
