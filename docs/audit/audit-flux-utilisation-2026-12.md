# Audit des flux d’utilisation — décembre 2026

## Objectif

Vérifier que chaque **écran Yeria** (GET JSON signé) et chaque **endpoint API** répond correctement, sans **404** ni **500** sur les parcours publics.

## Méthode

| Couche | Outil | Périmètre |
|--------|--------|-----------|
| Automatique | `npm run audit:routes` | 36 requêtes GET (vues + REST + admin CSRF) |
| CI | `npm run test:unit` (workspace api) | Auth, admin HTTP, écrans Yeria, migrations |
| Manuel obligatoire | App Yeria + jeton réel | POST formulaires, accept/refuse demandes, upload photos |

Script : `scripts/audit-liena-routes.mjs`

```bash
# Local (.env + Neon)
npm run audit:routes

# Production
BASE_URL=https://VOTRE-API.onrender.com npm run audit:routes
```

**Critères automatiques**

- Vues publiques : HTTP **200**, `Content-Type: application/json`, corps type vue signée Yeria.
- API protégée sans token : **401** `AUTHENTICATION_REQUIRED`.
- API publique : **200** + forme JSON attendue.

Les écrans prestataire / demande en **GET** peuvent répondre **200** avec une vue même sans Bearer (formulaire ou message) ; l’**action** (POST/PATCH) exige le token.

---

## Résultat audit automatique (26 déc. 2026)

### Environnement local (`createApp` + `DATABASE_URL` Neon)

**36 / 36 OK** — tous les chemins listés ci-dessous ouvrent une réponse JSON valide.

### `api-liena.netlify.app` (legacy)

**34 / 36 OK**

| Route | Problème |
|-------|-----------|
| `/cat-1` | **404** |
| `/cat-1/service-1` | **404** |

**Cause :** la function Netlify n’expose pas toutes les routes racine `cat-*` (config `path` / redirects). Sur **Render** (processus Express complet), ces routes **passent** en local.

**Recommandation :** privilégier Render pour l’API ; ou compléter `netlify/functions/api.mts` + `backend.toml` si Netlify reste en secours.

---

## Matrice des flux (parcours utilisateur)

### Client — découverte (sans compte / sans JWT)

| Étape | Route(s) | Statut audit |
|-------|----------|--------------|
| Accueil | `/`, `/home`, `/screens/home` | OK |
| Parcourir métiers | `/browse`, `/screens/categories` | OK |
| Choisir un métier | `/screens/categories/cat-N`, `/screens/home/browse/cat-N` | OK |
| Services du métier | `…/service-1` | OK |
| Liste prestataires | `…/providers`, `…/provider-1` | OK |
| Recherche | `/screens/search`, `/screens/search/services`, `/screens/search/results` | OK |
| Carte | `/screens/map`, `/map` | OK (GET = formulaire GPS) |
| Fiche prestataire | `/screens/providers/:id` | OK |

### Client — demande (JWT requis sur POST)

| Étape | Route | Audit auto | Manuel |
|-------|-------|------------|--------|
| Formulaire demande | `GET /screens/providers/:id/request` | 200 (vue) | Confirmer envoi POST avec Bearer |
| Création demande | `POST /screens/.../request` ou `POST /api/v1/requests` | Non couvert | **À tester dans Yeria** |
| Mes demandes | `GET /api/v1/requests/my-requests` | 401 sans token | Avec token |

**Manque produit :** `GET /api/v1/requests/:id` (détail) non implémenté.

### Prestataire — candidature

| Étape | Route | Audit auto | Manuel |
|-------|-------|------------|--------|
| Écran onboarding | `/become-provider`, `/screens/provider/onboarding` | OK | |
| Envoi candidature | `POST /become-provider`, `POST /screens/provider/onboarding` | Non couvert | Multipart + photos Cloudinary + Bearer |
| Suivi statut | `/screens/provider/status`, `/api/v1/providers/profile/me` | GET OK / REST 401 | Avec token |

### Prestataire — demandes reçues

| Étape | Route | Audit auto | Manuel |
|-------|-------|------------|--------|
| Liste | `/screens/provider/requests`, `/api/v1/providers/requests` | GET OK / 401 REST | PATCH accept/decline/complete avec Bearer |

### Administration (navigateur, hors Yeria)

| Étape | Route | Audit auto |
|-------|-------|------------|
| CSRF | `GET /api/v1/admin/csrf` | OK |
| Login + dashboard | cookie session | `test:unit` admin-http |
| Liste / revue prestataires | SPA + `/api/v1/admin/providers` | Tests + manuel Vercel (`VITE_API_URL`, CORS) |

---

## Tests unitaires (résumé)

```
npm run test:unit --workspace @liena/api
→ 14 tests passés (auth Yeria, admin, user HTTP mock, 18+ chemins Yeria ≠ 404, migrations, PEM)
```

---

## Ce que l’audit automatique ne couvre pas

1. **POST** : recherche, carte GPS, onboarding, demande service, transitions prestataire.
2. **JWT Yeria réel** (issuer, audience, expiration).
3. **Cloudinary** (upload portfolio).
4. **Admin** : login cross-origin (cookies `SameSite=None`), modération bout en bout.
5. **Données** : prestataire approuvé en base pour fiches / listes non vides (audit accepte vues « vide » ou catalogue).
6. **Performance** : cold start Render, timeouts Neon.

---

## Plan de validation manuelle (checklist)

- [ ] Yeria : `screens/home` → Parcourir → métier → service → fiche → demande (compte client).
- [ ] Yeria : Devenir prestataire → soumission → statut `PENDING` → validation admin → `APPROVED`.
- [ ] Yeria : Prestataire connecté → demandes reçues → accepter / refuser / terminer.
- [ ] Admin Vercel : connexion, file `PENDING`, approve, dashboard KPI.
- [ ] `npm run audit:routes` sur URL Render après deploy.

---

## Commandes

```powershell
npm run test:unit --workspace @liena/api
npm run audit:routes
$env:BASE_URL="https://VOTRE-API.onrender.com"; npm run audit:routes
```

Rapport technique précédent : [audit-technique-2025-11.md](./audit-technique-2025-11.md).