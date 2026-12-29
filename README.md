# Moi AIMER Toi ♥

Notre petit site à deux : décompte du temps ensemble, souvenirs en photos, vision boards
(un commun, un perso chacun, verrouillable), lettres scellées qui s'ouvrent à une date
choisie, petits mots et projets d'avenir. Sur la page d'accueil, une rose écrite avec
« je t'aime » dans 85 langues.

- **Site** : fichiers statiques (HTML, CSS, JavaScript sans build), publiés par GitHub Pages.
- **Données** : [Supabase](https://supabase.com) (comptes, base Postgres, photos privées).
- **Aucun texte personnel dans le code** : tout le contenu est dans la base, protégée par
  des règles de sécurité (Row Level Security). Le dépôt peut donc rester public.

## Mise en route (une seule fois)

1. Dans Supabase : **SQL Editor → New query**, coller `supabase/schema.sql`, **Run**.
2. **Authentication → Sign In / Providers** : désactiver *Allow new users to sign up*.
3. **Authentication → Users → Add user** : créer les deux comptes (e-mail + mot de passe,
   *Auto Confirm User* coché). Seuls les deux premiers comptes ont accès au site.
4. `js/config.js` contient l'URL du projet et la clé publique (*publishable / anon*).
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
| `js/app.js` | navigation et pages |
| `js/rose.js` | la rose « je t'aime » |
| `js/board.js` | l'éditeur de vision board |
| `supabase/schema.sql` | tables, règles de sécurité, stockage des photos |
| `js/vendor/supabase.js` | librairie Supabase (v2.121.0), copiée pour ne dépendre d'aucun CDN |
