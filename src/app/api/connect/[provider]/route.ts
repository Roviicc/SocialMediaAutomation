import { randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { authUrl, isProvider, providerConfigured, PROVIDER_ENV } from "@/lib/platforms";

// Starts the platform login: /api/connect/meta, /api/connect/linkedin, /api/connect/tiktok
export async function GET(request: Request, ctx: RouteContext<"/api/connect/[provider]">) {
  const { provider } = await ctx.params;
  const back = new URL("/accounts", request.url);
  if (!isProvider(provider)) {
    back.searchParams.set("error", "Unknown platform.");
    return NextResponse.redirect(back);
  }
  if (!providerConfigured(provider)) {
    back.searchParams.set("error", `Set ${PROVIDER_ENV[provider].join(" and ")} first.`);
    return NextResponse.redirect(back);
  }
  const state = randomBytes(16).toString("hex");
  const res = NextResponse.redirect(authUrl(provider, state));
  res.cookies.set(`oauth_state_${provider}`, state, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 600,
    path: "/",
  });
  return res;
}
