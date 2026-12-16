import { NextResponse, type NextRequest } from "next/server";
import { handleCallback, isProvider } from "@/lib/platforms";
import { saveConnectedAccounts } from "@/lib/accounts";

// The platform sends the owner back here after they approve the app.
export async function GET(request: NextRequest, ctx: RouteContext<"/api/connect/[provider]/callback">) {
  const { provider } = await ctx.params;
  const back = new URL("/accounts", request.url);
  const params = request.nextUrl.searchParams;
  const fail = (msg: string) => {
    back.searchParams.set("error", msg);
    const res = NextResponse.redirect(back);
    res.cookies.delete(`oauth_state_${provider}`);
    return res;
  };

  if (!isProvider(provider)) return fail("Unknown platform.");
  const error = params.get("error_description") || params.get("error_message") || params.get("error");
  if (error) return fail(error);

  const code = params.get("code");
  const state = params.get("state");
  const expected = request.cookies.get(`oauth_state_${provider}`)?.value;
  if (!code || !state || !expected || state !== expected) {
    return fail("The login link expired or didn't match. Please try connecting again.");
  }

  try {
    const accounts = await handleCallback(provider, code);
    const saved = await saveConnectedAccounts(accounts);
    back.searchParams.set("connected", String(saved));
    const res = NextResponse.redirect(back);
    res.cookies.delete(`oauth_state_${provider}`);
    return res;
  } catch (e) {
    return fail((e as Error).message);
  }
}
