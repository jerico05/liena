import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import type { RequestHandler } from "express";
import { createApp } from "../src/app";
import { HttpError } from "../src/middlewares/errorHandler";

const testAuthentication: RequestHandler = (request, _response, next) => {
  const authorization = request.get("authorization");
  if (!authorization) return next(new HttpError(401, "AUTHENTICATION_REQUIRED", "Token required."));
  request.user = {
    yeriaSub: authorization.replace(/^Bearer\s+/i, ""),
    audience: "service-liena",
    issuer: "yeria",
    expiresAt: 2_000_000_000,
  };
  next();
};

const paths = [
  "/my-requests",
  "/screens/home/my-requests",
  "/screens/client/requests",
  "/client/requests",
];

const app = createApp({ userAuthenticate: testAuthentication });
let server: ReturnType<typeof app.listen>;
let baseUrl: string;

before(async () => {
  await new Promise<void>((resolve) => {
    server = app.listen(0, () => {
      const address = server.address();
      assert.ok(address && typeof address === "object");
      baseUrl = `http://127.0.0.1:${address.port}`;
      resolve();
    });
  });
});

after(async () => {
  await new Promise<void>((resolve) => server.close(() => resolve()));
});

test("Mes demandes — chemins publics ne renvoient pas 404", async () => {
  for (const path of paths) {
    const response = await fetch(`${baseUrl}${path}`);
    assert.notEqual(response.status, 404, `${path} returned 404 (status ${response.status})`);
  }
});

test("Mes demandes — accueil via POST /screens/home", async () => {
  const unauth = await fetch(`${baseUrl}/screens/home`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ code: "my-requests" }),
  });
  assert.notEqual(unauth.status, 404);

  const authed = await fetch(`${baseUrl}/screens/home`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: "Bearer client-a",
    },
    body: JSON.stringify({ code: "my-requests" }),
  });
  assert.notEqual(authed.status, 404);
});