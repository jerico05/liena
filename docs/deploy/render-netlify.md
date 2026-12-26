# Déploiement Render (API) + Netlify (admin)

```
┌─────────────────────────────┐     HTTPS      ┌─────────────────────────────┐
│  Netlify — Admin            │ ──────────────►│  Render — Web Service       │
│  liena-admin.netlify.app    │  /api/v1/admin │  liena-api.onrender.com     │
│  SPA React (Vite)           │                │  Express + assets + Yeria   │
└─────────────────────────────┘                └─────────────────────────────┘
         │                                                  │
         │  VITE_API_URL (build)                            │  DATABASE_URL, PEM, Yeria…
         └──────────────────────────────────────────────────┘
                              App mobile Yeria
                              URL service = Render (racine)
```

L’API sur **Render** sert les **vues Yeria** et les **fichiers statiques** (`apps/api/assets`) sous :

- `https://VOTRE-API.onrender.com/assets/...`
- `https://VOTRE-API.onrender.com/screens/assets/...` (icônes / images des ActionGrid depuis `/screens/*`)

Les PNG des grilles d’actions et catégories sont **dans le dépôt Git** (`apps/api/assets/`). Aucun bucket séparé n’est requis pour ces icônes.

---

## Ce que vous devez fournir (checklist)

Rassemblez ces éléments **avant** de configurer Render et Netlify. **Ne les commitez pas** dans Git.

### 1. Dépôt Git

| Élément | Détail |
|---------|--------|
| Remote | URL GitHub / GitLab / Bitbucket connectable par Render **et** Netlify |
| Branche de prod | ex. `main` ou `bacula` (la même sur les deux plateformes) |

### 2. Base Neon (PostgreSQL)

| Élément | Où l’utiliser |
|---------|----------------|
| **`DATABASE_URL`** (connexion **poolée**, hôte `…-pooler…`) | **Render** (build + runtime) |
| **`DATABASE_URL_UNPOOLED`** (connexion **directe**) | **Local uniquement** (`npm run db:migrate:deploy`) |
| Migrations déjà appliquées | En local : `npm run db:migrate:deploy` + `npm run db:seed` si besoin |

### 3. URLs finales (à remplir après création des services)

| Nom | Exemple | Où |
|-----|---------|-----|
| **URL API Render** | `https://liena-api.onrender.com` | Render `APP_URL`, `PUBLIC_API_URL`, console Yeria |
| **URL admin Netlify** | `https://liena-admin.netlify.app` | Netlify `VITE_API_URL` (base API), Render `CORS_ORIGIN` |

### 4. Yeria (console [yeria.app/providers](https://yeria.app/providers))

| Élément | Détail |
|---------|--------|
| `YERIA_APP_ID` | Identifiant app |
| `YERIA_SERVICE_ID` | Identifiant service |
| `YERIA_BASE_URL` | Toujours `https://yeria.app` |
| **Clé publique** | Contenu complet de `service_public.pem` (enregistrée dans la console) |
| **Clé privée** | Contenu de `service_private.pem` → variable Render (voir ci-dessous) |
| URL du service | `https://VOTRE-API.onrender.com` |
| Écran d’entrée | `screens/home` |

### 5. Cloudinary (photos portfolio prestataire — obligatoire en prod)

| Variable Render |
|-----------------|
| `CLOUDINARY_CLOUD_NAME` |
| `CLOUDINARY_API_KEY` |
| `CLOUDINARY_API_SECRET` |

### 6. Administration

| Variable Render | Contrainte |
|-----------------|------------|
| `ADMIN_USERNAME` | Lettres/chiffres/`.` `_` `-` |
| `ADMIN_PASSWORD` | **≥ 12 caractères** en production, ≠ username |

### 7. Secrets Ed25519 sur Render

| Variable | Contenu |
|----------|---------|
| `SERVICE_ED25519_PRIVATE_KEY` | PEM privé (multiligne dans l’UI Render, ou une ligne — le code normalise) |

Optionnel : `SERVICE_ED25519_PUBLIC_KEY` (la console Yeria utilise surtout le PEM public collé à la main).

### 8. Netlify admin — une seule variable de build

| Variable | Valeur |
|----------|--------|
| `VITE_API_URL` | `https://VOTRE-API.onrender.com/api/v1` (sans `/` final après `v1`) |

### 9. Accès (si quelqu’un d’autre configure pour vous)

- Compte **Render** (invitation au service ou export des variables déjà saisies)
- Compte **Netlify** (site admin, variable `VITE_API_URL`)
- **Pas** besoin de m’envoyer les mots de passe en clair dans le chat : utilisez l’UI Render/Netlify ; partagez seulement les **URLs** et dites si une étape bloque.

---

## Render — configuration du Web Service

### Création

1. [dashboard.render.com](https://dashboard.render.com) → **New +** → **Web Service**.
2. Connecter le repo, choisir la **branche**.
3. Paramètres :

| Champ | Valeur |
|-------|--------|
| **Name** | `liena-api` (ou autre) |
| **Runtime** | Node |
| **Build Command** | `npm install && npm run build:render` |
| **Start Command** | `npm run start --workspace @liena/api` |
| **Health Check Path** | `/health` |
| **Instance type** | Free ou paid (free = veille / cold start) |

Alternative : déployer via **`render.yaml`** (Blueprint) à la racine du repo.

### Variables d’environnement (Render → Environment)

Copiez-collez **toutes** ces clés (valeurs selon votre checklist) :

```env
NODE_ENV=production
DATABASE_URL=postgresql://…-pooler….neon.tech/neondb?sslmode=require
APP_URL=https://VOTRE-SERVICE.onrender.com
PUBLIC_API_URL=https://VOTRE-SERVICE.onrender.com
CORS_ORIGIN=https://VOTRE-ADMIN.netlify.app
COOKIE_SAME_SITE=none
TRUST_PROXY_HOPS=1
ADMIN_USERNAME=…
ADMIN_PASSWORD=…
YERIA_BASE_URL=https://yeria.app
YERIA_APP_ID=…
YERIA_SERVICE_ID=…
SERVICE_ED25519_PRIVATE_KEY=-----BEGIN PRIVATE KEY-----
…
-----END PRIVATE KEY-----
CLOUDINARY_CLOUD_NAME=…
CLOUDINARY_API_KEY=…
CLOUDINARY_API_SECRET=…
```

`PORT` : **ne pas définir** — Render l’injecte.

`DATABASE_URL_UNPOOLED` : **inutile** sur Render (migrations en local).

### Après le premier deploy réussi

```bash
curl https://VOTRE-SERVICE.onrender.com/health
curl https://VOTRE-SERVICE.onrender.com/screens/home
curl -I https://VOTRE-SERVICE.onrender.com/screens/assets/images/categories/plumbing.png
curl -I https://VOTRE-SERVICE.onrender.com/screens/assets/images/actions/browse.png
```

Les deux derniers doivent répondre **200** `image/png` (icônes ActionGrid / catégories).

```bash
npm run audit:routes
# ou
BASE_URL=https://VOTRE-SERVICE.onrender.com npm run audit:routes
```

---

## Netlify — site admin uniquement

**Ne pas** utiliser `netlify/backend.toml` pour l’API : l’API est sur Render.

### Création / réglages

1. Netlify → **Add new site** → **Import an existing project** → même repo.
2. **Site configuration → Build & deploy → Build settings** :

| Réglage | Valeur |
|---------|--------|
| **Configuration file** | `netlify/admin.toml` |
| **Build command** | (défini dans `admin.toml`) `npm run build:netlify-admin` |
| **Publish directory** | `apps/admin/dist` |

3. **Environment variables** (scope **Build** ou All) :

```env
VITE_API_URL=https://VOTRE-SERVICE.onrender.com/api/v1
```

4. **Deploy** → **Clear cache and deploy** après chaque changement de `VITE_API_URL`.

5. **`netlify.toml` racine** ne doit **pas** imposer un build admin sur le site Render (il est vide de `[build]` — correct).

### Vérifier l’admin

1. Ouvrir `https://VOTRE-ADMIN.netlify.app`
2. F12 → Réseau : `GET https://VOTRE-SERVICE.onrender.com/api/v1/admin/csrf` → **200**
3. Connexion avec `ADMIN_USERNAME` / `ADMIN_PASSWORD`

Si « API injoignable » : mauvais `VITE_API_URL` (rebuild) ou `CORS_ORIGIN` sur Render ≠ URL Netlify admin.

---

## Icônes et images Yeria (ActionGrid / ActionList)

| Chemin dans la vue | Résolu côté client Yeria vers |
|--------------------|-------------------------------|
| `assets/images/categories/plumbing.png` | `GET /screens/assets/images/categories/plumbing.png` |
| `assets/icons/browse.png` | `GET /screens/assets/icons/browse.png` |

Fichiers source : `apps/api/assets/`. Ils doivent être **versionnés dans Git** (déjà le cas).

Si une image ne s’affiche pas :

1. Tester l’URL directe dans le navigateur (voir `curl -I` ci-dessus).
2. Vérifier que le deploy Render inclut bien le repo (pas seulement `dist/` sans `assets/`).
3. Vérifier `APP_URL` / console Yeria = domaine Render (pas une ancienne URL Netlify).

---

## Ordre de mise en production

1. Neon : migrations + seed.
2. Render : service + **toutes** les variables → deploy → `/health` + test assets PNG.
3. Noter l’URL Render.
4. Netlify admin : `admin.toml`, `VITE_API_URL` → deploy.
5. Render : mettre à jour `CORS_ORIGIN` avec l’URL Netlify admin exacte → redeploy API.
6. Console Yeria : URL service + clé publique + `screens/home`.
7. App Yeria : parcours accueil → Parcourir (grille métiers avec images).
8. `BASE_URL=https://…onrender.com npm run audit:routes`.

---

## Fichiers utiles dans le dépôt

| Fichier | Rôle |
|---------|------|
| `render.yaml` | Blueprint Render |
| `netlify/admin.toml` | Build admin Netlify |
| `package.json` → `build:render`, `build:netlify-admin` | Commandes build |
| `docs/api/yeria-config.md` | Détail Yeria / PEM |
| `docs/deploy/admin-netlify.md` | Dépannage admin |
| `docs/audit/audit-flux-utilisation-2026-12.md` | Audit des routes |