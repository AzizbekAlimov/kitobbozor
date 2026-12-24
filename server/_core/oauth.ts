import { COOKIE_NAME, ONE_YEAR_MS, OAUTH_STATE_COOKIE, decodeOAuthState, encodeOAuthState } from "@shared/const";
import { parse as parseCookieHeader } from "cookie";
import { randomUUID } from "crypto";
import type { Express, Request, Response } from "express";
import * as db from "../db";
import { getSessionCookieOptions } from "./cookies";
import { classifyAuthError, sdk, type OAuthUser } from "./sdk";

function getQueryParam(req: Request, key: string): string | undefined {
  const value = req.query[key];
  return typeof value === "string" ? value : undefined;
}

export function publicOrigin(req: Request): string {
  const host = String(req.headers["x-forwarded-host"] ?? req.headers.host ?? "").split(",")[0].trim();
  return `${/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host) ? "http" : "https"}://${host}`;
}

function safeReturnTo(value: unknown): "/" | "/profile" {
  return value === "/profile" ? "/profile" : "/";
}

export async function finishLogin(
  req: Request,
  res: Response,
  user: OAuthUser,
  sessionMs = ONE_YEAR_MS,
  returnTo: "/" | "/profile" = "/",
) {
  await sdk.syncOAuthUser(user);
  const sessionToken = await sdk.createSessionToken(user.openId, { name: user.name || "", expiresInMs: sessionMs });
  res.cookie(COOKIE_NAME, sessionToken, { ...getSessionCookieOptions(req), maxAge: sessionMs });
  res.redirect(302, returnTo);
}

const assertionRejected = (error: unknown) =>
  String(
    (error as { response?: { data?: { message?: unknown } } } | null)?.response?.data?.message ?? "",
  ).includes("invalid_client");

function logPlatformError(label: string, error: unknown) {
  const hint = assertionRejected(error)
    ? ": the platform rejected this server's client assertion; check MANUS_JWT_SECRET and MANUS_OAUTH_API_URL"
    : "";
  console.error(`${label} (${classifyAuthError(error)})${hint}`);
}

function clearOAuthState(res: Response) {
  res.clearCookie(OAUTH_STATE_COOKIE, { path: "/", secure: true, sameSite: "none" });
}

function loginFailed(res: Response, reason: "access_denied" | "provider_disabled" | "server_error", returnTo: "/" | "/profile" = "/") {
  res.redirect(302, `${returnTo}?login_error=${reason}`);
}

export function registerOAuthRoutes(app: Express) {
  app.get("/api/oauth/start", async (req: Request, res: Response) => {
    const provider = getQueryParam(req, "provider");
    if (provider !== "google" && provider !== "microsoft" && provider !== "github") {
      res.status(400).json({ error: "provider must be google, microsoft or github" });
      return;
    }

    const redirectUri = `${publicOrigin(req)}/api/oauth/callback`;
    const nonce = randomUUID();
    const mode = getQueryParam(req, "mode") === "link" ? "link" : "login";
    const returnTo = safeReturnTo(getQueryParam(req, "next"));
    let ownerOpenId: string | undefined;

    try {
      if (mode === "link") {
        const current = await sdk.authenticateRequest(req);
        ownerOpenId = current.openId;
      }
      const state = encodeOAuthState({ redirectUri, nonce, mode, ownerOpenId, returnTo });
      const redirectUrl = await sdk.startProviderLogin(provider, redirectUri, state);
      res.cookie(OAUTH_STATE_COOKIE, nonce, { path: "/", maxAge: 1_800_000, secure: true, sameSite: "none" });
      res.redirect(302, redirectUrl);
    } catch (error) {
      logPlatformError("[OAuth] Start failed", error);
      loginFailed(res, classifyAuthError(error) === "HTTP_403" ? "provider_disabled" : "server_error", returnTo);
    }
  });

  app.get("/api/oauth/callback", async (req: Request, res: Response) => {
    const code = getQueryParam(req, "code");
    const state = getQueryParam(req, "state");
    const loginError = getQueryParam(req, "error");

    if (loginError && !code) {
      const description = getQueryParam(req, "error_description");
      if (description && /^[a-z_]{1,64}$/.test(description)) console.error("[OAuth] Provider rejected the sign-in:", description);
      clearOAuthState(res);
      loginFailed(res, loginError === "access_denied" ? "access_denied" : "server_error");
      return;
    }

    if (!code || !state) {
      res.status(400).json({ error: "code and state are required" });
      return;
    }

    const oauthState = decodeOAuthState(state);
    const expectedNonce = parseCookieHeader(req.headers.cookie ?? "")[OAUTH_STATE_COOKIE];
    if (!oauthState.nonce || oauthState.nonce !== expectedNonce) {
      loginFailed(res, "server_error", safeReturnTo(oauthState.returnTo));
      return;
    }
    clearOAuthState(res);

    try {
      const tokenResponse = await sdk.exchangeCodeForToken(code, state);
      const userInfo = await sdk.getUserInfo(tokenResponse.accessToken);
      if (!userInfo.openId) {
        res.status(400).json({ error: "openId missing from user info" });
        return;
      }

      const returnTo = safeReturnTo(oauthState.returnTo);
      if (oauthState.mode === "link") {
        const current = await sdk.authenticateRequest(req);
        if (!oauthState.ownerOpenId || current.openId !== oauthState.ownerOpenId) throw new Error("LINK_SESSION_MISMATCH");
        await db.linkConnectedAccount(current.openId, providerForUser(userInfo), userInfo.openId, userInfo.email ?? null);
        res.redirect(302, "/profile?linked=google");
        return;
      }

      // A linked provider should sign into the owning Booklane account, not create a duplicate.
      const provider = providerForUser(userInfo);
      const hasConnectedAccountLookup = Object.prototype.hasOwnProperty.call(db, "getUserByConnectedAccount");
      const linkedOwner = hasConnectedAccountLookup
        ? await db.getUserByConnectedAccount(provider, userInfo.openId)
        : undefined;
      if (linkedOwner) {
        const sessionToken = await sdk.createSessionToken(linkedOwner.openId, { name: linkedOwner.name || userInfo.name || "" });
        res.cookie(COOKIE_NAME, sessionToken, { ...getSessionCookieOptions(req), maxAge: ONE_YEAR_MS });
        res.redirect(302, returnTo);
        return;
      }

      await finishLogin(req, res, { ...userInfo, loginMethod: provider }, ONE_YEAR_MS, returnTo);
    } catch (error) {
      logPlatformError("[OAuth] Callback failed", error);
      loginFailed(res, "server_error", safeReturnTo(oauthState.returnTo));
    }
  });
}

function providerForUser(user: OAuthUser): string {
  const provider = user.loginMethod ?? user.platform ?? "google";
  return provider.toLowerCase() === "google" ? "google" : provider.toLowerCase();
}
