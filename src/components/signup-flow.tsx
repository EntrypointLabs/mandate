"use client";

import Link from "next/link";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { useStore } from "@/lib/store";
import { AccountForm } from "./account-form";

const PrivySignup = dynamic(() => import("./signup-privy").then((module) => module.PrivySignup), {
  loading: () => <p className="auth-loading" role="status">Loading secure sign-in…</p>,
});

export type SignupProps = { next: string; startRegister: boolean };
export type AuthAdapter = {
  ready: boolean;
  finishing: boolean;
  error?: string;
  send: (email: string, mode: "login" | "register") => Promise<void>;
  verify: (code: string) => Promise<void>;
  oauth: (provider: "google" | "apple", mode: "login" | "register") => Promise<void>;
  logout: () => Promise<void>;
  retry: () => void;
};

export function Signup({ appId, allowDemo, demo, ...props }: SignupProps & {
  appId: string; allowDemo: boolean; demo: boolean;
}) {
  if (appId) return <PrivySignup {...props} appId={appId} />;
  if (demo && allowDemo) return <AccountForm {...props} />;
  return <SignupFlow {...props} allowDemo={allowDemo} />;
}

export function SignupFlow({ next, startRegister, auth, allowDemo = false }: SignupProps & {
  auth?: AuthAdapter; allowDemo?: boolean;
}) {
  const router = useRouter();
  const account = useStore((state) => state.account);
  const deskReady = useStore((state) => state.ready);
  const transact = useStore((state) => state.transact);
  const [mode, setMode] = useState<"login" | "register">(startRegister ? "register" : "login");
  const [step, setStep] = useState<"email" | "code">("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const exit = next.startsWith("/i/") ? next : "/explore";
  const disabled = !auth?.ready || busy;
  const demoHref = `/account?mode=${mode}&demo=1&next=${encodeURIComponent(next)}`;

  const changeStep = (value: typeof step) => { setError(""); setStep(value); };
  const switchMode = () => {
    setMode(mode === "register" ? "login" : "register");
    changeStep("email");
  };

  async function run(action: () => Promise<void>, message: string) {
    if (busy) return;
    setError("");
    setBusy(true);
    try { await action(); }
    catch { setError(message); }
    finally { setBusy(false); }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!auth?.ready) return;
    if (step === "email") {
      await run(async () => {
        await auth.send(email.trim(), mode);
        setCode("");
        changeStep("code");
      }, "We couldn’t send a code. Check your email address and try again.");
    } else {
      await run(() => auth.verify(code.trim()), "That code couldn’t be verified. Check it or request a new one.");
    }
  }

  return (
    <section className="auth-surface">
    <header className="auth-bar">
      <button type="button" disabled={busy} aria-label="Back" onClick={() => step === "code" && !account ? changeStep("email") : router.replace(exit)}>←</button>
      <Brand />
      <Link href={exit} aria-label="Close sign-in">×</Link>
    </header>
    {!account && !auth?.finishing && (mode === "register" || step === "code") && <div className="auth-progress" role="progressbar" aria-label="Email sign-in progress" aria-valuemin={1} aria-valuemax={2} aria-valuenow={step === "code" ? 2 : 1}>
      <i /><i data-reached={step === "code"} />
    </div>}
    <div className="auth-focus">
      {auth?.finishing ? (
        <>
          <h1>Opening your account</h1>
          <p className="auth-subtitle" role="status">Connecting your Privy sign-in to Mandate.</p>
          {auth.error && <><p className="auth-error" role="alert">{auth.error}</p>
            <button type="button" onClick={auth.retry} className="auth-primary">Try again</button></>}
        </>
      ) : account ? (
        <>
          <h1>Your account</h1>
          <p className="auth-subtitle">@{account.handle}</p>
          {account.email && <p>{account.email}</p>}
          <Link href={next} className="auth-primary">Continue</Link>
          <button type="button" disabled={busy} className="auth-secondary" onClick={() => void run(async () => {
            if (auth) await auth.logout();
            await transact({ action: "logout" });
            router.replace("/explore");
          }, "Couldn’t sign out. Try again.")}>Sign out</button>
          {error && <p className="auth-error" role="alert">{error}</p>}
        </>
      ) : (
        <>
          <h1>{step === "code" ? "Check your inbox." : mode === "register" ? "What’s your email?" : "Welcome back."}</h1>
          <p className="auth-subtitle">
            {step === "code" ? `Enter the one-time code sent to ${email}.` : mode === "register" ? "Use your email to create and secure your Mandate account." : "Sign in to pick up where you left off."}
          </p>
          {step === "email" && mode === "login" && (
            <>
              <div className="auth-methods">
                <button type="button" disabled={disabled} onClick={() => {
                  if (auth) void run(() => auth.oauth("google", mode), "Google sign-in could not start. Try again.");
                }}>Continue with Google</button>
                <button type="button" disabled={disabled} onClick={() => {
                  if (auth) void run(() => auth.oauth("apple", mode), "Apple sign-in could not start. Try again.");
                }}>Continue with Apple</button>
              </div>
              <div className="auth-divider">or</div>
            </>
          )}
          <form onSubmit={submit} className="auth-email-form">
            {step === "email" ? (
              <label key="email">Email address
                <input autoFocus type="email" autoComplete="email" maxLength={254} required value={email}
                  onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" />
              </label>
            ) : (
              <label key="code">Verification code
                <input autoFocus inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6}
                  required value={code} onChange={(event) => setCode(event.target.value.replace(/\D/g, ""))} placeholder="000000" />
              </label>
            )}
            {(error || auth?.error) && <p className="auth-error" role="alert">{error || auth?.error}</p>}
            <button type="submit" className="auth-primary" disabled={disabled || !deskReady || (step === "email" ? !email.trim() : code.length !== 6)}>
              {busy ? "One moment…" : step === "code" ? "Verify code" : mode === "register" ? "Continue" : "Log in"}
            </button>
            {step === "code" && auth && <button type="button" disabled={disabled} className="auth-secondary"
              onClick={() => void run(() => auth.send(email.trim(), mode), "Couldn’t resend. Wait a moment and try again.")}>Resend code</button>}
          </form>
          <button type="button" className="auth-secondary" onClick={switchMode}>{mode === "register" ? "Already have an account? Log in" : "No account? Create one"}</button>
          {auth ? <p className="auth-footnote">Secured by Privy</p> : <Unavailable allowDemo={allowDemo} demoHref={demoHref} />}
        </>
      )}
    </div>
    </section>
  );
}

function Brand() {
  return <span className="auth-brand"><i aria-hidden><b /><b /><b /><b /></i>Mandate</span>;
}

function Unavailable({ allowDemo, demoHref }: { allowDemo: boolean; demoHref: string }) {
  return <p className="auth-footnote">Privy sign-in isn’t configured here.
    {allowDemo && <> <Link href={demoHref}>Use demo account</Link></>}
  </p>;
}
