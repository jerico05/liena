import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { parseEnvironment } from "../src/config/env";
import { credentialsMatch } from "../src/modules/admin/admin-auth.security";
import { digestEqual } from "../src/modules/admin/security-tokens";

describe("admin auth configuration", () => {
  test("parseEnvironment applies development defaults", () => {
    const config = parseEnvironment({
      NODE_ENV: "development",
      DATABASE_URL: "postgresql://postgres:postgres@127.0.0.1:5432/liena_dev?schema=public",
      ADMIN_USERNAME: "admin",
      ADMIN_PASSWORD: "liena-admin-dev",
    });
    assert.equal(config.PORT, 3000);
  });

  test("cross-origin admin uses SameSite=None cookies when unset", () => {
    const config = parseEnvironment({
      NODE_ENV: "production",
      DATABASE_URL: "postgresql://test:test@127.0.0.1:5432/liena?schema=public",
      ADMIN_USERNAME: "admin",
      ADMIN_PASSWORD: "liena-admin-dev-strong",
      CORS_ORIGIN: "https://admin.example.netlify.app",
      APP_URL: "https://api.example.onrender.com",
      YERIA_APP_ID: "app",
      YERIA_SERVICE_ID: "svc",
      SERVICE_ED25519_PRIVATE_KEY: "-----BEGIN PRIVATE KEY-----\nMC4CAQAwBQYDK2VwBCIEIGbT0e0Y2y6V8Q8iZ8xN0Q8iZ8xN0Q8iZ8xN0Q8=\n-----END PRIVATE KEY-----",
      CLOUDINARY_CLOUD_NAME: "x",
      CLOUDINARY_API_KEY: "x",
      CLOUDINARY_API_SECRET: "x",
    });
    assert.equal(config.COOKIE_SAME_SITE, "none");
  });

  test("empty optional Yeria settings are treated as unset", () => {
    const config = parseEnvironment({
      NODE_ENV: "development",
      DATABASE_URL: "postgresql://test:test@127.0.0.1:5432/liena_dev?schema=public",
      ADMIN_USERNAME: "admin",
      ADMIN_PASSWORD: "liena-admin-dev",
      YERIA_APP_ID: "",
      YERIA_SERVICE_ID: "",
    });
    assert.equal(config.YERIA_APP_ID, undefined);
    assert.equal(config.YERIA_SERVICE_ID, undefined);
  });

  test("credentialsMatch compares hashed administrator secrets", () => {
    process.env.ADMIN_USERNAME = "admin";
    process.env.ADMIN_PASSWORD = "liena-admin-dev";
    assert.equal(credentialsMatch("admin", "liena-admin-dev"), true);
    assert.equal(credentialsMatch("admin", "wrong"), false);
    assert.equal(digestEqual("admin", "admin"), true);
  });
});
