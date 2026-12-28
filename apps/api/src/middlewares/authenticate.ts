import type { Request, RequestHandler } from "express";
import { YeriaPlatformUnreachableError } from "@numerum-tech/yeriasdk";
import { config } from "../config/env";
import { getYeriaApp, yeriaConfig } from "../config/yeria";
import { HttpError } from "./errorHandler";

type VerifiedClaims = { sub: string; aud: string; iss: string; exp: number; iat?: number; kid?: string };
type TokenVerifier = (token: string, audience: string) => Promise<VerifiedClaims>;

/** Authenticate a client or provider request with a Yeria service token. */
function tryDevBearerAuth(request: Request): boolean {
  const devSub = process.env.YERIA_DEV_AUTH_SUB?.trim();
  if (config.NODE_ENV !== "development" || !devSub) return false;
  const authorization = request.get("authorization");
  if (!/^Bearer\s+dev$/i.test(authorization ?? "")) return false;
  request.user = {
    yeriaSub: devSub,
    audience: "dev",
    issuer: "local",
    expiresAt: Math.floor(Date.now() / 1000) + 86_400,
  };
  return true;
}

export function createAuthenticate(verifyToken: TokenVerifier, audience: string): RequestHandler {
  return async (request, _response, next) => {
    if (tryDevBearerAuth(request)) {
      next();
      return;
    }
    const authorization = request.get("authorization");
    const match = authorization?.match(/^Bearer\s+([^\s]+)$/i);
    if (!match) {
      next(new HttpError(401, "AUTHENTICATION_REQUIRED", "Un jeton Yeria valide est requis."));
      return;
    }

    try {
      const claims = await verifyToken(match[1], audience);
      request.user = {
        yeriaSub: claims.sub,
        audience: claims.aud,
        issuer: claims.iss,
        expiresAt: claims.exp,
        issuedAt: claims.iat,
        keyId: claims.kid,
      };
      next();
    } catch (error) {
      if (error instanceof YeriaPlatformUnreachableError) {
        next(new HttpError(503, "YERIA_UNAVAILABLE", "Impossible de joindre Yeria pour vérifier le jeton."));
        return;
      }
      next(new HttpError(401, "INVALID_YERIA_TOKEN", "Le jeton Yeria est invalide ou expiré."));
    }
  };
}

/** Renseigne `request.user` si un Bearer valide est présent, sans bloquer la requête. */
export async function tryAttachYeriaUser(request: Request): Promise<void> {
  if (request.user) return;
  const authorization = request.get("authorization");
  const match = authorization?.match(/^Bearer\s+([^\s]+)$/i);
  if (!match) return;

  const yeria = getYeriaApp();
  if (!yeria || !yeriaConfig.serviceId) return;

  try {
    const claims = await yeria.verifyUserToken(match[1], yeriaConfig.serviceId);
    request.user = {
      yeriaSub: claims.sub,
      audience: claims.aud,
      issuer: claims.iss,
      expiresAt: claims.exp,
      issuedAt: claims.iat,
      keyId: claims.kid,
    };
  } catch {
    // Navigation publique : ignorer un jeton absent ou invalide.
  }
}

export const authenticate: RequestHandler = (request, response, next) => {
  const yeria = getYeriaApp();
  if (!yeria || !yeriaConfig.serviceId) {
    next(new HttpError(503, "YERIA_NOT_CONFIGURED", "L’authentification Yeria n’est pas configurée."));
    return;
  }
  return createAuthenticate(
    (token, audience) => yeria.verifyUserToken(token, audience),
    yeriaConfig.serviceId,
  )(request, response, next);
};
