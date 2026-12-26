# Source Git — `jerico05/liena`

Render et Netlify doivent pointer sur **votre dépôt GitHub**, pas sur `git.numerum.tech`.

| Service | Dépôt | Branche |
|---------|--------|---------|
| Render (`liena`) | `https://github.com/jerico05/liena` | `bacula` |
| Netlify (`adminliena`) | `https://github.com/jerico05/liena` | `bacula` |

## Remote local

```bash
git remote add jerico https://github.com/jerico05/liena.git   # si absent
git push -u jerico bacula
```

Le remote `origin` peut rester sur Numerum pour l’équipe ; **ne l’utilisez pas** pour Render/Netlify.

## Netlify admin — fichier de config

Dans l’UI du site **adminliena** :

| Champ | Valeur |
|-------|--------|
| **Configuration file** | `apps/admin/netlify.toml` |
| **Build command** | `npm run build:netlify-admin` (racine du dépôt) |
| **Publish directory** | `apps/admin/dist` |
| **Functions directory** | `netlify/admin-no-functions` |

Si l’UI Netlify a été mal configurée (build en erreur, `functions_dir` pointant vers un fichier), réappliquer les réglages avec :

```bash
node scripts/fix-netlify-admin-site.mjs
node scripts/netlify-trigger-build.mjs
```

Variable d’environnement de build : **`VITE_API_URL`** = **`/api/v1`** (réécriture dans `apps/admin/netlify.toml` vers Render — cookies admin sur le même domaine).

## Render — variables critiques

| Variable | Valeur prod |
|----------|-------------|
| `CORS_ORIGIN` | `https://adminliena.netlify.app` |
| `COOKIE_SAME_SITE` | `none` |
| `APP_URL` | `https://liena.onrender.com` |
| `PUBLIC_API_URL` | `https://liena.onrender.com` |

Après changement d’env sur Render : **Manual Deploy** ou attendre l’auto-deploy sur push `bacula`.