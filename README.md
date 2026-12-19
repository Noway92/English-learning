# vocab-app

Application mobile-first d'apprentissage de l'anglais (Vite 7 + React 19 + Supabase + Vercel `cdg1`), installable en PWA sur smartphone (thème sombre raffiné + bascule clair/sombre).

## Fonctionnalités (v2)
- **Accueil (`/`)** : tableau de bord du jour (mots dus, série/streak en date locale, objectif quotidien réglable, répartition de maîtrise, ajout rapide).
- **Réviser (`/revision`)** : moteur de répétition espacée **SM-2** à 4 boutons (*À revoir / Difficile / Bien / Facile*, réinsertion intra-session sur *À revoir*) avec 4 modes en 1 tap :
  - **Classique** : flashcard ou saisie libre tolérante aux accents, variantes (`/`, `,`) et fautes de frappe mineures.
  - **QCM rapide** : 4 choix tactiles piochés dans le lexique complet.
  - **Écoute** : synthèse vocale anglaise (`en-US` / `en-GB`, vitesse `1×` / `0.75×`, déverrouillage synchrone iOS-safe suivi d'une lecture différée après affichage de la carte).
  - **En contexte** (`src/lib/cloze.js`) : phrase à trous construite depuis `example_en` (le mot, même conjugué, est masqué), indice en français, 4 choix issus du lexique (même nature grammaticale, autres catégories d'abord). Les mots dont l'exemple ne contient pas le mot sont exclus (compteur affiché sous les modes).
  - Portée *À réviser* (`next_review_at <= now()`) ou *Maîtrisés* (`/revision?scope=perfect`, `/perfect` redirige automatiquement).
- **Pratiquer (`/practice`)** : 3 ateliers (100 % autonomes, sans API externe) :
  - **Phrasal verbs & Idioms** (50 entrées en contexte B1–C1) : exploration, audio, quiz rapide et ajout en 1 tap au lexique personnel sans doublons.
  - **Mini-drills de grammaire** (48 questions B1–C1 sur 6 thèmes pièges francophones) : séries courtes avec explication immédiate et suivi de maîtrise.
  - **TOEIC** (`ToeicExam`) : l'onglet regroupe tout le TOEIC.
    - **Pack TOEIC** : bouton « Ajouter tous les mots du pack TOEIC au lexique » (`PackImportCard`) : insère les mots absents parmi les 108 du cheat sheet `docs/TOEIC/` (`src/data/toeicPack.js`, avec exemple et note) dans le compte connecté (RLS), sans toucher aux mots existants.
    - **6 TOEIC à interface identique** : *Examen 1 à 5* (contenu fixe : mêmes questions à chaque fois, seul l'ordre des questions et des réponses est mélangé) et *Mix aléatoire* (tirage dans toute la banque, questions non vues en priorité). Pour chacun : *Examen complet* (44 questions, ~28 min) ou une seule partie.
    - **Écoute** (Parts 2, 3, 4) lue par la synthèse vocale (`speakSequence` dans `src/lib/speech.js`, voix grave/aiguë pour les dialogues) ; texte affiché à la place si la synthèse est indisponible ; transcription au bilan. **Lecture** (Parts 5, 6, 7). Pas de Part 1 (photos).
    - Banque : `src/data/toeicBank.js` (Part 2 : 30 questions, Part 3 et 4 : 10 scripts chacun, Part 5 : 60 phrases, Part 6 et 7 : 10 documents chacun). Chaque unité appartient à un examen fixe (`index % 5`). Les mots du pack servent de base (au moins 60 % des questions y sont liées, vérifié par test) ; les erreurs proposent d'ajouter le mot au lexique.
    - Chrono optionnel, pas de correction pendant l'examen, bilan par partie, erreurs expliquées en français. Meilleurs scores et questions vues sont gardés en `localStorage` (`vocab_toeic_v2`, par appareil) : aucune table dédiée.
- **Lexique (`/vocabulary`)** : cartes mobiles empilées / liste desktop, recherche instantanée, filtres par maîtrise et catégorie (préservant les catégories existantes), ajout/édition avec phrases d'exemple et notes (`WordModal`), suppression confirmée.
- **Mode d'emploi (`/guide`)** : page hors barre d'onglets (icône `?` de l'en-tête) expliquant le rôle de chaque onglet, le parcours conseillé, ce qui est propre au compte ou commun, avec captures dans `public/guide/` (voir ci-dessous).
- **PWA & mobile** : `public/manifest.webmanifest` + icônes `180`/`192`/`512` (sans Service Worker offline), barre d'onglets en bas masquée pendant les sessions actives, préférences locales (`localStorage`, clé `vocab_prefs_v1`).

### Données par compte ou communes
- **Par compte (RLS `user_id`)** : lexique, planning SM-2, activité quotidienne, progression Phrasal / Grammaire.
- **Communes (dans le code)** : questions Phrasal, Grammaire, TOEIC et catalogue du pack TOEIC.

### Régénérer les captures du mode d'emploi
Les captures (`public/guide/*.png`, 390×844 à l'échelle ×2) sont prises avec Playwright (Chromium) sur des **données fictives** : lancer `npm run dev` avec `VITE_SUPABASE_URL=https://demo.supabase.co`, une clé et un e-mail factices dans `VITE_EMAILS_AUTORISES`, injecter dans `localStorage` une session `sb-demo-auth-token` valide 30 jours et intercepter `https://demo.supabase.co/**` (`route`) pour répondre aux tables `vocabulary`, `vocab_daily_activity` et `vocab_item_progress`. Aucun compte ni secret réel n'est utilisé.

## Connexion & sécurité
Production : `https://english-learning.leyhuelic.fr`.
L'authentification passe par Google via **Supabase Auth**, sur le **même projet Supabase que `manga-reader`** (mêmes comptes `auth.users`).
Toutes les tables de `vocab-app` (`vocabulary`, `vocab_daily_activity`, `vocab_item_progress`) ont une colonne `user_id` (`default auth.uid()`) et une RLS `auth.uid() = user_id` (`for all to authenticated using (...) with check (...)`) ; la fonction RPC `vocab_record_activity` s'exécute en `security invoker` (réservée au rôle `authenticated`).

### Liaison Google Cloud Console (GCP) ↔ Supabase Auth
Le flux OAuth Google fonctionne en 3 maillons (`src/pages/Login.jsx` appelle `supabase.auth.signInWithOAuth({ provider: "google", options: { redirectTo: window.location.origin } })`) :

```
vocab-app (https://english-learning.leyhuelic.fr)
  → Supabase Auth (projet partagé avec manga-reader)
    → Google OAuth (projet GCP)
      → callback Supabase : https://<project-ref>.supabase.co/auth/v1/callback
        → retour sur window.location.origin (session récupérée automatiquement côté SPA)
```

Configuration des URLs de liaison :
- **Google Cloud Console (GCP)** → *APIs & Services → Credentials* (OAuth client ID de type *Web application*) :
  - *Authorized redirect URI* : `https://<project-ref>.supabase.co/auth/v1/callback`.
  - Le *Client ID* et le *Client Secret* Google sont renseignés dans **Supabase** → *Authentication → Providers → Google* (jamais dans le code ni dans `.env`).
- **Supabase** → *Authentication → URL Configuration → Redirect URLs* :
  - Autoriser les origines de retour de `vocab-app` : `https://english-learning.leyhuelic.fr`, `https://english-learning.leyhuelic.fr/**`, `http://localhost:5173/**` et les previews Vercel (`https://*-<team>.vercel.app/**`).

### Ajouter ou retirer un utilisateur autorisé (les 2 verrous)
Pour autoriser un nouveau compte Google (ou révoquer un accès), **2 verrous** entrent en jeu :

1. **Verrou 1 — Google Cloud Console (GCP)**
   - Aller dans **Google Auth Platform / OAuth consent screen → Audience → Test users** et ajouter (ou retirer) l'adresse Google.
   - Indispensable tant que l'application GCP est en mode **Testing** (Google refuse sinon la connexion avant le retour vers Supabase). Pour ouvrir sans gérer cette liste dans GCP, il faudrait passer l'application en **In production**.
   - **Attention** : la liste *Test users* est partagée à l'échelle du projet GCP (commun avec `manga-reader` et `fiches-revisions`) ; toute modification impacte les trois sites.
2. **Verrou 2 — Application / Vercel (`VITE_EMAILS_AUTORISES`) & isolation Supabase**
   - Dans **Vercel** → *Settings → Environment Variables* (et `.env` en local), ajouter ou retirer l'adresse dans `VITE_EMAILS_AUTORISES` (adresses séparées par des virgules, insensible à la casse ; liste vide = aucun compte autorisé).
   - **Redéploiement obligatoire sur Vercel** : `VITE_EMAILS_AUTORISES` étant une variable `VITE_*` injectée au build Vite (`src/App.jsx`), une modification dans Vercel ne prend effet qu'après un nouveau déploiement.
   - **Comportement** : la vérification est faite dans le navigateur (`src/App.jsx`) — un compte absent de `VITE_EMAILS_AUTORISES` reçoit « Ce compte Google n'est pas autorisé. » et est immédiatement déconnecté (`supabase.auth.signOut()`).
   - **Côté Supabase** : il n'existe **aucune table d'allowlist ni filtre par e-mail dans les policies SQL**. La protection réelle des données repose sur la RLS `auth.uid() = user_id` : chaque compte connecté ne voit et ne modifie que ses propres données.
   - *(Optionnel lors d'un retrait)* Supprimer aussi le compte dans **Supabase → Authentication → Users** — attention, le projet Supabase est partagé avec `manga-reader` et les clés étrangères `on delete cascade` suppriment les données `vocab-app` de cet utilisateur.

## Mise en place initiale
1. Importer la table `vocabulary` dans le projet Supabase de `manga-reader` (ne pas importer `tableuser`, abandonnée).
2. Se connecter une première fois à `vocab-app` avec Google, puis coller `supabase/migration-auth.sql` dans le SQL Editor.
3. Vérifier la liaison GCP ↔ Supabase décrite ci-dessus (*Authorized redirect URI* dans GCP + *Redirect URLs* dans Supabase avec `https://english-learning.leyhuelic.fr/**`, `http://localhost:5173/**` et les previews Vercel).
4. `.env` (et Vercel) : renseigner `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` (projet partagé) et `VITE_EMAILS_AUTORISES` (comme `EMAILS_AUTORISES` de `manga-reader`).

## Migration v2 (`supabase/migration-v2.sql`)
Migration SQL 100 % additive et idempotente (colonnes d'exemples/notes et SM-2 sur `vocabulary`, tables préfixées `vocab_daily_activity` et `vocab_item_progress` avec RLS, RPC `vocab_record_activity`). À appliquer **manuellement** dans Supabase → SQL Editor **avant** la bascule en production de la v2 (la v1 reste compatible) :

1. Exécuter d'abord les 3 requêtes lecture seule indiquées en commentaire en tête de `supabase/migration-v2.sql` (vérification des colonnes de `vocabulary`, absence de collision `vocab_*` dans `public` avec `manga-reader`, volume et lignes avec `next_review_at is null`).
2. Coller et exécuter l'intégralité de `supabase/migration-v2.sql` dans Supabase → SQL Editor.
3. Tester la branche en Preview Vercel (via `git push`, y compris audio iOS, clavier mobile et OAuth Google en mode PWA standalone) avant de merger sur `main`.

## Commandes
- `npm run dev` — serveur de développement Vite (`http://localhost:5173`)
- `npm test` — tests unitaires Vitest (moteur SM-2, correction tolérante, streak, QCM, catégories, synthèse vocale `speech`, intégrité des packs B1–C1, phrase à trous `cloze`, pack et examens TOEIC)
- `npm run lint` — ESLint
- `npm run build` — build de production (`dist/`)
- `npm run preview` — prévisualisation locale du build (`http://localhost:4173`)
