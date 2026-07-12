import { NextResponse } from "next/server";

export interface SessionTokens {
  accessToken: string;
  orgToken: string;
}

const isProd = process.env.NODE_ENV === "production";

const baseCookieOptions = {
  httpOnly: true,
  secure: isProd,
  sameSite: "strict" as const,
  path: "/",
};

const ONE_DAY = 60 * 60 * 24;

export function applySessionCookies(
  response: NextResponse,
  tokens: SessionTokens,
) {
  response.cookies.set("access_token", tokens.accessToken, {
    ...baseCookieOptions,
    maxAge: ONE_DAY,
  });
  response.cookies.set("org_token", tokens.orgToken, {
    ...baseCookieOptions,
    maxAge: ONE_DAY,
  });
}

export function clearSessionCookies(response: NextResponse) {
  response.cookies.delete("access_token");
  response.cookies.delete("org_token");
}
