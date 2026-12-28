/**
 * Valide CSRF + login admin contre l’API prod (ou BASE_URL).
 * Utilise ADMIN_USERNAME / ADMIN_PASSWORD depuis l’environnement ou le .env à la racine.
 */
import fs from "node:fs";
import path from "node:path";

const ORIGIN = process.env.ADMIN_ORIGIN ?? "https://adminliena.netlify.app";
const BASE = (
  process.env.API_BASE ?? "https://adminliena.netlify.app/api/v1"
).replace(/\/$/, "");
const ADMIN_ROOT = `${BASE}/admin`;
const DEBUG = process.env.DEBUG_LOGIN === "1";

function loadEnvFile() {
  const envPath = path.join(process.cwd(), ".env");
  if (!fs.existsSync(envPath)) return;
  for (const line of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const t = line.trim();
    if (!t || t.startsWith("#")) continue;
    const i = t.indexOf("=");
    if (i < 0) continue;
    const key = t.slice(0, i).trim();
    let val = t.slice(i + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (!(key in process.env)) process.env[key] = val;
  }
}

loadEnvFile();

const jar = new Map();

function mergeCookies(response) {
  const getSetCookie = response.headers.getSetCookie?.bind(response.headers);
  const lines = getSetCookie ? getSetCookie() : [];
  for (const line of lines) {
    const [pair] = line.split(";");
    const sep = pair.indexOf("=");
    if (sep < 0) continue;
    const name = pair.slice(0, sep).trim();
    const value = pair.slice(sep + 1);
    if (!value) jar.delete(name);
    else jar.set(name, value);
  }
}

function cookieHeader() {
  return [...jar.entries()].map(([n, v]) => `${n}=${v}`).join("; ");
}

let failed = 0;
function ok(label, cond) {
  console.log(cond ? `✓ ${label}` : `✗ ${label}`);
  if (!cond) failed = 1;
}

console.log(`Origin: ${ORIGIN}`);
console.log(`API:    ${ADMIN_ROOT}`);

const csrfRes = await fetch(`${ADMIN_ROOT}/csrf`, {
  headers: { Origin: ORIGIN },
  credentials: "include",
});
mergeCookies(csrfRes);
const csrfJson = await csrfRes.json().catch(() => ({}));
ok("GET /admin/csrf → 200", csrfRes.status === 200);
ok("csrfToken présent", typeof csrfJson.csrfToken === "string");
const allowOrigin = csrfRes.headers.get("access-control-allow-origin");
ok(`CORS allow-origin = admin`, allowOrigin === ORIGIN);

const username = process.env.ADMIN_USERNAME;
const password = process.env.ADMIN_PASSWORD;
if (!username || !password) {
  console.log("\n⚠ ADMIN_USERNAME / ADMIN_PASSWORD absents — arrêt après CSRF.");
  process.exit(failed);
}

const loginRes = await fetch(`${ADMIN_ROOT}/login`, {
  method: "POST",
  headers: {
    Origin: ORIGIN,
    "Content-Type": "application/json",
    "X-CSRF-Token": csrfJson.csrfToken,
    Cookie: cookieHeader(),
  },
  body: JSON.stringify({ username, password, rememberDevice: false }),
});
mergeCookies(loginRes);
const loginJson = await loginRes.json().catch(() => ({}));
ok("POST /admin/login → 200", loginRes.status === 200);
ok("session username", loginJson?.data?.username === username);
if (DEBUG) console.log("cookies après login:", [...jar.keys()].join(", "));

const dashRes = await fetch(`${ADMIN_ROOT}/dashboard`, {
  headers: { Origin: ORIGIN, Cookie: cookieHeader() },
});
const dashJson = await dashRes.json().catch(() => ({}));
ok(`GET /admin/dashboard → 200 (reçu ${dashRes.status})`, dashRes.status === 200);
ok("dashboard summary", dashJson?.data?.summary != null);
if (DEBUG && dashRes.status !== 200) console.log("dashboard body", dashJson);

console.log(failed ? "\nÉchec validation login." : "\nLogin admin validé (API + cookies + CORS).");
process.exit(failed);