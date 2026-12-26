/**
 * Aligne Render avec .env + PEM locaux (sans afficher les secrets).
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const SERVICE_ID = "srv-dcnpn3nb9u1s73ctcd7g";

function renderKey() {
  const raw = fs.readFileSync(path.join(os.homedir(), ".render", "cli.yaml"), "utf8");
  const m = raw.match(/^\s*key:\s*(\S+)/m);
  if (!m) throw new Error("render login requis");
  return m[1];
}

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

async function setEnv(apiKey, key, value) {
  const res = await fetch(
    `https://api.render.com/v1/services/${SERVICE_ID}/env-vars/${encodeURIComponent(key)}`,
    {
      method: "PUT",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({ value }),
    },
  );
  if (!res.ok) throw new Error(`${key}: ${res.status} ${await res.text()}`);
  console.log(`OK ${key} (${value.length} car.)`);
}

loadEnvFile();
const apiKey = renderKey();
const tasks = [];

const adminPassword = process.env.ADMIN_PASSWORD;
if (adminPassword) {
  if (adminPassword.length < 12) {
    console.error("ADMIN_PASSWORD dans .env < 12 caractères — allongez-le sur Render et dans .env");
    process.exit(1);
  }
  tasks.push(setEnv(apiKey, "ADMIN_PASSWORD", adminPassword));
}

for (const [key, file] of [
  ["SERVICE_ED25519_PRIVATE_KEY", "service_private.pem"],
  ["SERVICE_ED25519_PUBLIC_KEY", "service_public.pem"],
]) {
  const pemPath = path.join(process.cwd(), file);
  if (fs.existsSync(pemPath)) {
    tasks.push(setEnv(apiKey, key, fs.readFileSync(pemPath, "utf8").trim() + "\n"));
  }
}

await Promise.all(tasks);
console.log("Variables secrètes synchronisées — déclenchez un redeploy Render.");