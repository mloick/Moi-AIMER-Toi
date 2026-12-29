# Moi AIMER Toi ♥

Notre petit site à deux : décompte du temps ensemble, souvenirs en photos, vision boards
(un commun, un perso chacun, verrouillable), lettres scellées qui s'ouvrent à une date
choisie, petits mots et projets d'avenir. Sur la page d'accueil, une rose écrite avec
« je t'aime » dans 85 langues.

- **Site** : fichiers statiques (HTML, CSS, JavaScript sans build), publiés par GitHub Pages.
- **Données** : [Supabase](https://supabase.com) (comptes, base Postgres, photos privées).
- **Aucun texte personnel dans le code** : tout le contenu est dans la base, protégée par
  des règles de sécurité (Row Level Security). Le dépôt peut donc rester public.

## Mise en route

**Comptes** : chacun crée son compte directement sur le site (prénom, nom, petit surnom,
e-mail, mot de passe, couleur de cœur). On se connecte ensuite avec son surnom. Seuls les
deux premiers comptes ont accès ; au-delà, l'inscription affiche que les places sont prises.

Dans Supabase → **Authentication** :
- laisser **Allow new users to sign up** activé (sinon l'inscription sur le site est refusée) ;
- conseillé : désactiver **Confirm email**, pour que le compte marche tout de suite ;
- **URL Configuration → Site URL** : l'adresse du site GitHub Pages.

**Base de données** : les fichiers de `supabase/migrations/` sont appliqués automatiquement
par GitHub Actions (`.github/workflows/supabase.yml`) dès qu'ils arrivent sur `main`.
Sur une pull request, l'action vérifie seulement (sans rien changer). Il faut créer une fois
deux secrets dans GitHub → Settings → Secrets and variables → Actions :
- `SUPABASE_ACCESS_TOKEN` : jeton perso créé sur supabase.com/dashboard/account/tokens ;
- `SUPABASE_DB_PASSWORD` : le mot de passe de la base choisi à la création du projet.

Pour changer la base plus tard : ajouter un nouveau fichier `AAAAMMJJHHMMSS_nom.sql`
dans `supabase/migrations/`, ne jamais modifier un fichier déjà appliqué.

`js/config.js` contient l'URL du projet et la clé publique (*publishable / anon*).
Ne jamais y mettre la clé `service_role`.

## Essayer sans Supabase

Ajouter `?demo` à l'adresse (ex. `index.html?demo`) : le site tourne avec des données
gardées dans le navigateur. Comptes de démo : `elle@demo` / `lui@demo`, mot de passe `demo`.

En local : `python3 -m http.server 8000` puis ouvrir http://localhost:8000/?demo

## Organisation

| Fichier | Rôle |
| --- | --- |
| `index.html` | la page unique |
| `css/app.css` | tout le style |
| `js/db.js` | accès aux données (Supabase, ou démo locale) |
| `js/main.js` | navigation, pages, mots doux et notifications, album, souvenirs, vision boards, lettres et surprise, fête du 1er janvier |
| `js/rose3d.js` | l'écrin de l'accueil : la rose entièrement faite de « je t'aime » (pétales, tige, feuilles), rendu ciné |
| `js/scene.js` | les avatars 3D personnalisables (studio) |
| `js/geo.js` | le globe de la distance entre vos deux villes |
| `js/three/` | Three.js r170, copié dans le site (pas de CDN, pas de build) |
| `supabase/functions/pin-preview` | lit l'image d'une épingle Pinterest pour le vision board |
| `supabase/migrations/` | tables, règles de sécurité, stockage des photos (appliqués automatiquement) |
| `.github/workflows/supabase.yml` | applique les migrations à la base |
| `js/vendor/supabase.js` | librairie Supabase (v2.121.0), copiée pour ne dépendre d'aucun CDN |
