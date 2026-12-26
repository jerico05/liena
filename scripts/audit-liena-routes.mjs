/**
 * Audit HTTP des flux Liena (vues Yeria + API REST + admin).
 *
 * Usage :
 *   node --import tsx scripts/audit-liena-routes.mjs
 *   BASE_URL=https://api.example.com node scripts/audit-liena-routes.mjs
 *
 * Sans BASE_URL : démarre createApp() sur un port éphémère (charge .env racine).
 */
import dotenv from "dotenv";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
dotenv.config({ path: path.join(root, ".env") });

const { createApp } = await import("../apps/api/src/app.ts");

/** GET public — doit renvoyer une vue signée (200 JSON) ou redirection métier valide, jamais 404/500. */
const PUBLIC_VIEW_GET = [
  { path: "/", flux: "Yeria — entrée racine" },
  { path: "/home", flux: "Yeria — accueil alias" },
  { path: "/screens/home", flux: "Yeria — accueil" },
  { path: "/browse", flux: "Yeria — parcourir (racine)" },
  { path: "/screens/categories", flux: "Yeria — grille métiers" },
  { path: "/screens/categories/cat-1", flux: "Yeria — métier cat-1" },
  { path: "/screens/categories/1", flux: "Yeria — métier id numérique" },
  { path: "/screens/categories/cat-1/service-1", flux: "Yeria — services métier" },
  { path: "/screens/categories/cat-1/providers", flux: "Yeria — liste prestataires" },
  { path: "/screens/home/browse/cat-1", flux: "Yeria — trail home/browse" },
  { path: "/cat-1", flux: "Yeria — cat racine service" },
  { path: "/cat-1/service-1", flux: "Yeria — trail racine" },
  { path: "/screens/search", flux: "Yeria — recherche" },
  { path: "/screens/search/services", flux: "Yeria — choix service recherche" },
  { path: "/screens/map", flux: "Yeria — carte (formulaire)" },
  { path: "/map", flux: "Yeria — carte racine" },
  { path: "/search", flux: "Yeria — recherche racine" },
  { path: "/become-provider", flux: "Yeria — onboarding (écran)" },
  { path: "/screens/provider/onboarding", flux: "Yeria — formulaire prestataire" },
  { path: "/screens/providers/1", flux: "Yeria — fiche prestataire" },
  { path: "/screens/search/results", flux: "Yeria — résultats recherche" },
  { path: "/screens/categories/cat-1/service-1/provider-1", flux: "Yeria — fiche depuis trail catégorie" },
];

/** GET protégé — sans Bearer : 401 attendu (pas 404). */
const AUTH_VIEW_GET = [
  { path: "/screens/providers/1/request", flux: "Demande service — formulaire" },
  { path: "/screens/provider/manage", flux: "Prestataire — gestion" },
  { path: "/screens/provider/status", flux: "Prestataire — statut" },
  { path: "/screens/provider/requests", flux: "Prestataire — demandes reçues" },
  { path: "/screens/provider/submit", flux: "Prestataire — soumission" },
];

const PUBLIC_API_GET = [
  { path: "/health", flux: "API — santé", expectJson: (b) => b?.status === "ok" },
  { path: "/api/v1", flux: "API — racine v1", expectJson: (b) => b?.name === "liena-api" },
  { path: "/api/v1/categories", flux: "API — catégories", expectJson: (b) => Array.isArray(b?.data) },
  { path: "/api/v1/providers", flux: "API — prestataires publics", expectJson: (b) => Array.isArray(b?.data) },
  { path: "/api/v1/admin/csrf", flux: "Admin — CSRF", expectJson: (b) => typeof b?.csrfToken === "string" },
];

const STATIC_ASSETS_GET = [
  { path: "/screens/assets/images/categories/plumbing.png", flux: "Asset — image catégorie" },
  { path: "/screens/assets/images/actions/browse.png", flux: "Asset — image action browse" },
  { path: "/screens/assets/icons/browse.png", flux: "Asset — icône browse" },
];

const AUTH_API_GET = [
  { path: "/api/v1/providers/profile/me", flux: "REST — mon profil prestataire" },
  { path: "/api/v1/requests/my-requests", flux: "REST — mes demandes client" },
  { path: "/api/v1/providers/requests", flux: "REST — demandes prestataire" },
  { path: "/api/v1/admin/me", flux: "Admin — session" },
];

function isSignedViewBody(body) {
  if (!body || typeof body !== "object") return false;
  if (body.error?.code) return body.error.code === "YERIA_NOT_CONFIGURED";
  return "view" in body || "signature" in body || "payload" in body || "data" in body;
}

async function fetchJson(baseUrl, routePath, init = {}) {
  const response = await fetch(`${baseUrl}${routePath}`, init);
  const text = await response.text();
  let body = null;
  try {
    body = text ? JSON.parse(text) : null;
  } catch {
    body = { _raw: text.slice(0, 120) };
  }
  return { status: response.status, body, contentType: response.headers.get("content-type") ?? "" };
}

async function main() {
  let baseUrl = process.env.BASE_URL?.replace(/\/+$/, "");
  let server;
  if (!baseUrl) {
    const app = createApp();
    await new Promise((resolve) => {
      server = app.listen(0, resolve);
    });
    const addr = server.address();
    baseUrl = `http://127.0.0.1:${addr.port}`;
    console.log(`Audit local : ${baseUrl}\n`);
  } else {
    console.log(`Audit distant : ${baseUrl}\n`);
  }

  const rows = [];
  let failures = 0;

  for (const { path: routePath, flux } of PUBLIC_VIEW_GET) {
    const { status, body, contentType } = await fetchJson(baseUrl, routePath);
    const ok =
      status === 200 &&
      contentType.includes("application/json") &&
      (isSignedViewBody(body) || body?.error?.code === "YERIA_NOT_CONFIGURED");
    if (!ok) failures += 1;
    rows.push({ flux, routePath, status, ok: ok ? "OK" : "FAIL", note: body?.error?.code ?? (ok ? "vue JSON" : "statut ou corps invalide") });
  }

  for (const { path: routePath, flux } of AUTH_VIEW_GET) {
    const { status, body } = await fetchJson(baseUrl, routePath);
    const ok = status === 401 || (status === 200 && isSignedViewBody(body));
    if (!ok) failures += 1;
    rows.push({
      flux,
      routePath,
      status,
      ok: ok ? "OK" : "FAIL",
      note: status === 401 ? "401 sans token (attendu)" : body?.error?.code ?? "",
    });
  }

  for (const { path: routePath, flux, expectJson } of PUBLIC_API_GET) {
    const { status, body } = await fetchJson(baseUrl, routePath);
    const ok = status === 200 && expectJson(body);
    if (!ok) failures += 1;
    rows.push({ flux, routePath, status, ok: ok ? "OK" : "FAIL", note: body?.error?.code ?? "" });
  }

  for (const { path: routePath, flux } of STATIC_ASSETS_GET) {
    const response = await fetch(`${baseUrl}${routePath}`);
    const ok = response.status === 200 && (response.headers.get("content-type") ?? "").includes("image");
    if (!ok) failures += 1;
    rows.push({
      flux,
      routePath,
      status: response.status,
      ok: ok ? "OK" : "FAIL",
      note: response.headers.get("content-type") ?? "",
    });
  }

  for (const { path: routePath, flux } of AUTH_API_GET) {
    const { status, body } = await fetchJson(baseUrl, routePath);
    const ok = status === 401;
    if (!ok) failures += 1;
    rows.push({ flux, routePath, status, ok: ok ? "OK" : "FAIL", note: body?.error?.code ?? "" });
  }

  console.log("| Flux | Route | HTTP | Résultat | Note |");
  console.log("|------|-------|------|----------|------|");
  for (const row of rows) {
    console.log(`| ${row.flux} | \`${row.routePath}\` | ${row.status} | ${row.ok} | ${row.note} |`);
  }

  console.log(`\nTotal : ${rows.length} checks, ${failures} échec(s).`);
  if (server) await new Promise((r) => server.close(r));
  process.exit(failures > 0 ? 1 : 0);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});