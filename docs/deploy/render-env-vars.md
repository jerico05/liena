# Variables Render — service `liena`

Référence alignée sur `apps/api/src/config/env.ts`. Les migrations Prisma se font **en local** (`DATABASE_URL_UNPOOLED`), pas sur Render.

## À conserver

| Variable | Rôle |
|----------|------|
| `NODE_ENV` | `production` |
| `DATABASE_URL` | PostgreSQL Neon (URL **poolée**) |
| `APP_URL` | `https://liena.onrender.com` (URL publique API + Yeria) |
| `CORS_ORIGIN` | `https://adminliena.netlify.app` (sans slash final) |
| `COOKIE_SAME_SITE` | `none` (ou laisser vide : auto si `APP_URL` ≠ `CORS_ORIGIN`) |
| `TRUST_PROXY_HOPS` | `1` |
| `ADMIN_USERNAME` / `ADMIN_PASSWORD` | Console admin |
| `YERIA_BASE_URL` | `https://yeria.app` |
| `YERIA_APP_ID` / `YERIA_SERVICE_ID` | Console Yeria |
| `SERVICE_ED25519_PRIVATE_KEY` | PEM **inline** (obligatoire Render ; les fichiers `.pem` ne sont pas déployés) |
| `SERVICE_ED25519_PUBLIC_KEY` | PEM inline (recommandé) |
| `CLOUDINARY_*` | Trois variables (prod) |

`PORT` est en général fourni par Render.

## À ne pas mettre sur Render

| Variable | Pourquoi |
|----------|----------|
| `PUBLIC_API_URL` | Non lue par l’API — utiliser `APP_URL` |
| `DATABASE_URL_UNPOOLED` | Migrations / seed en local uniquement |
| `VITE_*` | Build admin Netlify uniquement |
| `YERIA_SERVICE_*_PATH` | Chemins fichiers PEM locaux |
| `NEON_*`, `NGROK_*`, `RESEND_*`, `EMAIL_*`, `TEST_DATABASE_URL` | Dev / tests / outils, pas l’API |

## Audit CLI

```bash
node scripts/render-audit-env.mjs          # liste + conseils
node scripts/render-audit-env.mjs --delete # supprime les clés inutiles connues
```

Nécessite `render login` (clé dans `~/.render/cli.yaml`).