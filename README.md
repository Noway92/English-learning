# vocab-app

Application mobile-first d'apprentissage de l'anglais (Vite 7 + React 19 + Supabase + Vercel `cdg1`), installable en PWA sur smartphone (thème sombre raffiné + bascule clair/sombre).

## Fonctionnalités (v2)
- **Accueil (`/`)** : tableau de bord du jour (mots dus, série/streak en date locale, objectif quotidien réglable, répartition de maîtrise, ajout rapide).
- **Réviser (`/revision`)** : moteur de répétition espacée **SM-2** à 4 boutons (*À revoir / Difficile / Bien / Facile*, réinsertion intra-session sur *À revoir*) avec 3 modes en 1 tap :
  - **Classique** : flashcard ou saisie libre tolérante aux accents, variantes (`/`, `,`) et fautes de frappe mineures.
  - **QCM rapide** : 4 choix tactiles piochés dans le lexique complet.
  - **Écoute** : synthèse vocale anglaise (`en-US` / `en-GB`, vitesse `1×` / `0.75×`, déverrouillage synchrone iOS-safe suivi d'une lecture différée après affichage de la carte).
  - Portée *À réviser* (`next_review_at <= now()`) ou *Maîtrisés* (`/revision?scope=perfect`, `/perfect` redirige automatiquement).
- **Pratiquer (`/practice`)** : 2 modules curatés **B1–C1** (100 % autonomes, sans API externe) :
  - **Phrasal verbs & Idioms** (50 entrées en contexte) : exploration, audio, quiz rapide et ajout en 1 tap au lexique personnel sans doublons.
  - **Mini-drills de grammaire** (48 questions sur 6 thèmes pièges francophones) : séries courtes avec explication immédiate et suivi de maîtrise.
- **Lexique (`/vocabulary`)** : cartes mobiles empilées / liste desktop, recherche instantanée, filtres par maîtrise et catégorie (préservant les catégories existantes), ajout/édition avec phrases d'exemple et notes (`WordModal`), suppression confirmée.
- **PWA & mobile** : `public/manifest.webmanifest` + icônes `180`/`192`/`512` (sans Service Worker offline), barre d'onglets en bas masquée pendant les sessions actives, préférences locales (`localStorage`, clé `vocab_prefs_v1`).

## Connexion & sécurité
Google via Supabase Auth, sur le **même projet Supabase que manga-reader** (mêmes comptes).
Toutes les tables de `vocab-app` (`vocabulary`, `vocab_daily_activity`, `vocab_item_progress`) ont une colonne `user_id` et une RLS `auth.uid() = user_id` (`for all to authenticated using (...) with check (...)`) ; la fonction RPC `vocab_record_activity` s'exécute en `security invoker`.

## Mise en place initiale
1. Importer la table `vocabulary` dans le projet Supabase de manga-reader (ne pas importer `tableuser`, abandonnée).
2. Se connecter une première fois à vocab-app avec Google, puis coller `supabase/migration-auth.sql` dans le SQL Editor.
3. Supabase → Authentication → URL Configuration → Redirect URLs : ajouter l'URL de vocab-app (prod, `http://localhost:5173/**`, previews Vercel).
4. `.env` (et Vercel) : `VITE_SUPABASE_URL` et `VITE_SUPABASE_ANON_KEY` du projet partagé, et `VITE_EMAILS_AUTORISES`
   (adresses Gmail autorisées, séparées par des virgules, comme `EMAILS_AUTORISES` de manga-reader).
   Liste vide = personne ne peut entrer. Le contrôle se fait dans le navigateur (compte refusé = déconnexion immédiate) ;
   la protection réelle des données reste la RLS par `user_id`.

## Migration v2 (`supabase/migration-v2.sql`)
Migration SQL 100 % additive et idempotente (colonnes d'exemples/notes et SM-2 sur `vocabulary`, tables préfixées `vocab_daily_activity` et `vocab_item_progress` avec RLS, RPC `vocab_record_activity`). À appliquer **manuellement** dans Supabase → SQL Editor **avant** la bascule en production de la v2 (la v1 reste compatible) :

1. Exécuter d'abord les 3 requêtes lecture seule indiquées en commentaire en tête de `supabase/migration-v2.sql` (vérification des colonnes de `vocabulary`, absence de collision `vocab_*` dans `public` avec `manga-reader`, volume et lignes avec `next_review_at is null`).
2. Coller et exécuter l'intégralité de `supabase/migration-v2.sql` dans Supabase → SQL Editor.
3. Tester la branche en Preview Vercel (via `git push`, y compris audio iOS, clavier mobile et OAuth Google en mode PWA standalone) avant de merger sur `main`.

## Commandes
- `npm run dev` — serveur de développement Vite (`http://localhost:5173`)
- `npm test` — tests unitaires Vitest (moteur SM-2, correction tolérante, streak, QCM, catégories, synthèse vocale `speech`, intégrité des packs B1–C1)
- `npm run lint` — ESLint
- `npm run build` — build de production (`dist/`)
- `npm run preview` — prévisualisation locale du build (`http://localhost:4173`)
