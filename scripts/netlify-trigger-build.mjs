import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const SITE_ID = "cca88477-d05d-4c25-b9f3-cc6dd6f57303";

function token() {
  const cfg = JSON.parse(
    fs.readFileSync(path.join(os.homedir(), "AppData", "Roaming", "netlify", "Config", "config.json"), "utf8"),
  );
  return cfg.users[cfg.userId].auth.token;
}

const res = await fetch(`https://api.netlify.com/api/v1/sites/${SITE_ID}/builds`, {
  method: "POST",
  headers: {
    Authorization: `Bearer ${token()}`,
    "Content-Type": "application/json",
  },
  body: JSON.stringify({ clear_cache: true }),
});
const json = await res.json();
if (!res.ok) {
  console.error(res.status, json);
  process.exit(1);
}
console.log("build", json.id);