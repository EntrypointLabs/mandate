import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { DeskError, endSession, getAccount, indexSettings, placeOrder, publication, publishIndex, readDesk, SESSION_AGE, signIn, signInWithPrivy, simulateIndex, tradeOrder, updateIndexSettings } from "@/lib/desk-db";
import { syncedRead, syncedWrite } from "@/lib/desk-sync";
import { demoAccountsAllowed, privySettings, verifyPrivyToken } from "@/lib/privy-server";
import { getStocks } from "@/lib/stocks";

const SESSION = "mandate_session";
const indexes = z.string().min(1).max(120);
const credentials = z.object({
  email: z.email().trim().toLowerCase().max(254),
  password: z.string().min(8).max(128),
  handle: z.string().trim().toLowerCase().regex(/^[a-z0-9_]{3,20}$/).optional(),
});
const actionSchema = z.discriminatedUnion("action", [
  credentials.extend({ action: z.literal("login") }),
  credentials.extend({ action: z.literal("register"), handle: credentials.shape.handle.unwrap() }),
  z.object({ action: z.literal("logout") }),
  z.object({ action: z.literal("privy-login"), token: z.string().min(1).max(12000) }),
  z.object({ action: z.literal("publish"), index: publication }),
  z.object({ action: z.literal("trade"), order: tradeOrder }),
  z.object({ action: z.literal("move"), indexId: indexes, symbol: z.string().max(15), factor: z.union([z.literal(1.15), z.literal(1.6), z.literal(0.8)]) }),
  z.object({ action: z.literal("reset"), indexId: indexes }),
  z.object({ action: z.literal("approve"), indexId: indexes }),
  z.object({ action: z.literal("settings"), indexId: indexes, change: indexSettings }),
]);

const json = (value: unknown, status = 200) => NextResponse.json(value, {
  status, headers: { "Cache-Control": "private, no-store" },
});

function sessionAccount(token?: string) {
  const user = getAccount(token);
  return user?.password !== "privy" && !demoAccountsAllowed() ? null : user;
}

async function sessionResponse(request: NextRequest, token: string) {
  const stocks = await getStocks();
  const response = json({ desk: await syncedRead(() => readDesk(sessionAccount(token), stocks)) });
  response.cookies.set(SESSION, token, { httpOnly: true, sameSite: "lax", secure: request.nextUrl.protocol === "https:", path: "/", maxAge: SESSION_AGE });
  return response;
}

export async function GET(request: NextRequest) {
  const stocks = await getStocks();
  return json(await syncedRead(() => readDesk(sessionAccount(request.cookies.get(SESSION)?.value), stocks)));
}

export async function POST(request: NextRequest) {
  try {
    const origin = request.headers.get("origin");
    if (request.headers.get("sec-fetch-site") === "cross-site" ||
        (origin && new URL(origin).host !== request.headers.get("host"))) {
      return json({ error: "Open Mandate directly to continue." }, 403);
    }
    if (!request.headers.get("content-type")?.startsWith("application/json")) {
      return json({ error: "Use a JSON request." }, 415);
    }
    const body = await request.text();
    if (body.length > 48_000) return json({ error: "This request is too large." }, 413);
    const parsed = actionSchema.safeParse(JSON.parse(body));
    if (!parsed.success) return json({ error: "Check the form fields and try again." }, 400);
    const command = parsed.data;
    const oldToken = request.cookies.get(SESSION)?.value;
    const settings = privySettings();
    if (command.action === "privy-login") {
      if (!settings.configured) return json({ error: "Privy sign-in is unavailable on this deployment." }, 503);
      const subject = await verifyPrivyToken(command.token, settings).catch(() => null);
      if (!subject) return json({ error: "Your sign-in could not be verified. Try signing in again." }, 401);
      return sessionResponse(request, await syncedWrite(() => signInWithPrivy(settings.appId, subject, oldToken)));
    }
    if (command.action === "login" || command.action === "register") {
      if (!demoAccountsAllowed()) return json({ error: "Continue with Privy to sign in." }, 403);
      const token = await syncedWrite(() => signIn({ email: command.email, password: command.password,
        handle: command.action === "register" ? command.handle : undefined }, oldToken));
      return sessionResponse(request, token);
    }
    if (command.action === "logout") {
      const stocks = await getStocks();
      const desk = await syncedWrite(() => { endSession(oldToken); return readDesk(null, stocks); });
      const response = json({ desk });
      response.cookies.delete(SESSION);
      return response;
    }

    const stocks = await getStocks();
    const result = await syncedWrite(() => {
      const user = sessionAccount(oldToken);
      if (!user) throw new DeskError("Sign in to continue.", 401);
      switch (command.action) {
        case "publish": {
          const index = publishIndex(user, command.index, stocks);
          return { desk: readDesk(user, stocks), index };
        }
        case "trade": {
          const order = placeOrder(user, command.order, stocks);
          return { desk: readDesk(user, stocks), order };
        }
        case "move":
          simulateIndex(user, command.indexId, { kind: "move", symbol: command.symbol, factor: command.factor }, stocks);
          break;
        case "approve":
        case "reset":
          simulateIndex(user, command.indexId, { kind: command.action }, stocks);
          break;
        case "settings":
          updateIndexSettings(user, command.indexId, command.change);
          break;
      }
      return { desk: readDesk(user, stocks) };
    });
    return json(result);
  } catch (error) {
    if (error instanceof DeskError) return json({ error: error.message }, error.status);
    if (error instanceof SyntaxError) return json({ error: "Invalid request." }, 400);
    console.error("Mandate demo request failed", error);
    return json({ error: "Something went wrong. Try again." }, 500);
  }
}
