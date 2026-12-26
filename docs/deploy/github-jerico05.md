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
| **Configuration file** | `netlify/admin.toml` |
| **Build command** | (défini dans le TOML) `npm run build:netlify-admin` |
| **Publish directory** | `apps/admin/dist` |
| **Functions directory** | `netlify/admin-no-functions` |

Variable d’environnement de build : **`VITE_API_URL`** = `https://liena.onrender.com/api/v1`

## Render — variables critiques

| Variable | Valeur prod |
|----------|-------------|
| `CORS_ORIGIN` | `https://adminliena.netlify.app` |
| `COOKIE_SAME_SITE` | `none` |
| `APP_URL` | `https://liena.onrender.com` |
| `PUBLIC_API_URL` | `https://liena.onrender.com` |

Après changement d’env sur Render : **Manual Deploy** ou attendre l’auto-deploy sur push `bacula`.