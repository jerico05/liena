/**
 * Corrige les build settings du site Netlify adminliena (GitHub jerico05/liena).
 * Usage: node scripts/fix-netlify-admin-site.mjs
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const SITE_ID = "cca88477-d05d-4c25-b9f3-cc6dd6f57303";

function netlifyToken() {
  const cfgPath = path.join(os.homedir(), "AppData", "Roaming", "netlify", "Config", "config.json");
  const cfg = JSON.parse(fs.readFileSync(cfgPath, "utf8"));
  const userId = cfg.userId;
  const token = cfg.users?.[userId]?.auth?.token;
  if (!token) throw new Error("Token Netlify introuvable — exécutez `netlify login`");
  return token;
}

const body = {
  build_settings: {
    repo_url: "https://github.com/jerico05/liena",
    repo_branch: "bacula",
    provider: "github",
    cmd: "npm run build:netlify-admin",
    dir: "apps/admin/dist",
    functions_dir: "netlify/admin-no-functions",
    configuration_file_path: "apps/admin/netlify.toml",
    base: "",
    package_path: "",
  },
};

const res = await fetch(`https://api.netlify.com/api/v1/sites/${SITE_ID}`, {
  method: "PATCH",
  headers: {
    Authorization: `Bearer ${netlifyToken()}`,
    "Content-Type": "application/json",
  },
  body: JSON.stringify(body),
});

const json = await res.json();
if (!res.ok) {
  console.error("Échec API Netlify", res.status, json);
  process.exit(1);
}

console.log("Site mis à jour :", json.name);
console.log("Build command:", json.build_settings?.cmd);
console.log("Publish dir:", json.build_settings?.dir);
console.log("Functions dir:", json.build_settings?.functions_dir);
console.log("Config file:", json.build_settings?.configuration_file_path);
console.log("Branch:", json.build_settings?.repo_branch);

const buildRes = await fetch(`https://api.netlify.com/api/v1/sites/${SITE_ID}/builds`, {
  method: "POST",
  headers: {
    Authorization: `Bearer ${netlifyToken()}`,
    "Content-Type": "application/json",
  },
  body: JSON.stringify({ clear_cache: true }),
});
const build = await buildRes.json();
if (!buildRes.ok) {
  console.error("Échec déclenchement build", buildRes.status, build);
  process.exit(1);
}
if (process.argv.includes("--build-only")) {
  console.log("Build déclenché:", build.id);
} else {
  console.log("Build déclenché:", build.id, build.state);
}