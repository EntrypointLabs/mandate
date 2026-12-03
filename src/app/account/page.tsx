import { Signup } from "@/components/signup-flow";
import { demoAccountsAllowed, privySettings } from "@/lib/privy-server";

export const instant = false;

export default async function Page({ searchParams }: PageProps<"/account">) {
  const query = await searchParams;
  const next = typeof query.next === "string" && /^\/(?:create|portfolio|creator|i\/[\w-]+)(?:[?#]|$)/.test(query.next)
    ? query.next : "/portfolio";
  const settings = privySettings();
  return <Signup key={`${next}/${query.mode ?? ""}`} next={next} startRegister={query.mode === "register" || query.mode === "signup"}
    appId={settings.configured ? settings.appId : ""} allowDemo={demoAccountsAllowed(settings)} />;
}
