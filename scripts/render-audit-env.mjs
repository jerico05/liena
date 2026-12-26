/**
 * Audit / nettoie les variables Render du service Liena (n’affiche jamais les valeurs).
 * Usage: node scripts/render-audit-env.mjs [--delete]
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const SERVICE_ID = "srv-dcnpn3nb9u1s73ctcd7g";
const DELETE = process.argv.includes("--delete");

/** Variables utilisées par l’API @liena/api en prod (src/config/env.ts + database.ts). */
const KEEP = new Set([
  "NODE_ENV",
  "PORT",
  "DATABASE_URL",
  "APP_URL",
  "CORS_ORIGIN",
  "TRUST_PROXY_HOPS",
  "COOKIE_SAME_SITE",
  "ADMIN_USERNAME",
  "ADMIN_PASSWORD",
  "YERIA_BASE_URL",
  "YERIA_APP_ID",
  "YERIA_SERVICE_ID",
  "SERVICE_ED25519_PRIVATE_KEY",
  "SERVICE_ED25519_PUBLIC_KEY",
  "CLOUDINARY_CLOUD_NAME",
  "CLOUDINARY_API_KEY",
  "CLOUDINARY_API_SECRET",
  "DATABASE_POOL_MAX",
  "DATABASE_CONNECT_TIMEOUT_MS",
]);

/** Legacy / autre plateforme — safe à retirer sur Render Web Service Liena. */
const AUTO_REMOVE_KEYS = new Set([
  "PUBLIC_API_URL",
  "DATABASE_URL_UNPOOLED",
  "VITE_API_URL",
  "NPM_CONFIG_PRODUCTION",
  "YERIA_SERVICE_PRIVATE_KEY_PATH",
  "YERIA_SERVICE_PUBLIC_KEY_PATH",
  "YERIA_DEV_KEY_ID",
  // Dev / tests / tooling — non lus par @liena/api
  "EMAIL_FROM",
  "RESEND_API_KEY",
  "NEON_BRANCH",
  "NEON_BRANCH_ID",
  "NEON_FUNCTION_HOST_SUFFIX",
  "NGROK_TUNNEL_URL",
  "TEST_DATABASE_URL",
]);

function readRenderKey() {
  const raw = fs.readFileSync(path.join(os.homedir(), ".render", "cli.yaml"), "utf8");
  const m = raw.match(/^\s*key:\s*(\S+)/m);
  if (!m) throw new Error("Clé API Render introuvable — `render login`");
  return m[1];
}

async function listEnvVars(key) {
  const all = [];
  let cursor = null;
  for (;;) {
    const url = new URL(`https://api.render.com/v1/services/${SERVICE_ID}/env-vars`);
    url.searchParams.set("limit", "100");
    if (cursor) url.searchParams.set("cursor", cursor);
    const res = await fetch(url, { headers: { Authorization: `Bearer ${key}` } });
    const body = await res.json();
    if (!res.ok) throw new Error(`List env: ${res.status} ${JSON.stringify(body)}`);
    if (!Array.isArray(body)) throw new Error(`Réponse inattendue: ${JSON.stringify(body).slice(0, 200)}`);
    for (const row of body) {
      const ev = row.envVar ?? row;
      all.push({ key: ev.key });
    }
    const last = body[body.length - 1];
    cursor = last?.cursor;
    if (!cursor || body.length < 100) break;
  }
  return all;
}

async function deleteEnvVar(apiKey, envVarKey) {
  const res = await fetch(
    `https://api.render.com/v1/services/${SERVICE_ID}/env-vars/${encodeURIComponent(envVarKey)}`,
    { method: "DELETE", headers: { Authorization: `Bearer ${apiKey}` } },
  );
  if (!res.ok && res.status !== 204) {
    throw new Error(`DELETE ${envVarKey}: ${res.status} ${await res.text()}`);
  }
}

function classify(key) {
  if (KEEP.has(key)) return "garder";
  if (AUTO_REMOVE_KEYS.has(key)) return "à supprimer";
  if (key.startsWith("VITE_") || key.startsWith("NETLIFY_")) return "à supprimer";
  return "à vérifier manuellement";
}

const apiKeyVal = readRenderKey();
const vars = await listEnvVars(apiKeyVal);
const keys = [...new Set(vars.map((v) => v.key))].sort();

console.log("Service Render: liena (" + SERVICE_ID + ")\n");
for (const k of keys) {
  console.log(`  ${k.padEnd(40)} ${classify(k)}`);
}

const requiredMissing = [...KEEP].filter(
  (k) => !["PORT", "DATABASE_POOL_MAX", "DATABASE_CONNECT_TIMEOUT_MS", "YERIA_BASE_URL", "COOKIE_SAME_SITE", "TRUST_PROXY_HOPS", "SERVICE_ED25519_PUBLIC_KEY"].includes(k) && !keys.includes(k),
);
if (requiredMissing.length) {
  console.log("\n⚠ Manquantes (critiques en prod) :", requiredMissing.join(", "));
}

const toRemove = vars.filter((v) => classify(v.key) === "à supprimer");
console.log(`\n${keys.length} variable(s) — ${toRemove.length} suppression(s) proposée(s).`);

if (!DELETE) {
  console.log("\nExécuter : node scripts/render-audit-env.mjs --delete");
  process.exit(0);
}

const removed = new Set();
for (const v of toRemove) {
  if (removed.has(v.key)) continue;
  await deleteEnvVar(apiKeyVal, v.key);
  console.log(`Supprimé: ${v.key}`);
  removed.add(v.key);
}
console.log("\nTerminé. Déclenchez un redeploy Render si le service tourne déjà.");