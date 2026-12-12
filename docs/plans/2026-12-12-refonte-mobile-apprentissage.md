# Plan : Refonte mobile-first et enrichissement de l'apprentissage (`vocab-app` v2)

- **Convention détectée** : règle 5 de `planning-conventions` (aucune convention déclarée, pas d'`openspec/`, `docs/adr/` ni `docs/plans/` existant) → plan simple dans `docs/plans/2026-12-12-refonte-mobile-apprentissage.md`.
- **Niveau de risque** : **heavy** (migration SQL sur projet Supabase partagé avec `manga-reader`, refonte complète UI/UX mobile-first + moteur SRS + 2 nouveaux modules). Direction challengée par `advisor`, plan relu par `reviewer`.

## Objectif & hors-périmètre

**Objectif** : Transformer `vocab-app` en une application d'apprentissage de l'anglais fluide, esthétique et pensée pour le téléphone (PWA installable, thème sombre raffiné + clair), avec un moteur de révision SM-2 multi-modes (*Classique*, *QCM*, *Écoute*) et deux modules B1–C1 autonomes (*Phrasal verbs & Idioms* et *Mini-drills de grammaire*).

**Hors-périmètre (Non-goals)** :
- Aucune intégration IA / API LLM payante en V1 (100 % autonome, 0 € d'API).
- Pas de Service Worker ni de mode hors-ligne complet (`manifest.webmanifest` + icônes + meta iOS suffisent pour l'installation écran d'accueil).
- Pas de module *Verbes irréguliers* dans cette V1 (périmètre volontairement sobre).
- Pas de table `vocab_user_settings` en BDD : les préférences locales (thème, accent, vitesse audio, objectif quotidien) restent en `localStorage` (`vocab_prefs_v1`).
- Aucune modification du modèle d'authentification (Google OAuth + liste blanche `VITE_EMAILS_AUTORISES` + RLS `auth.uid() = user_id`).

## Décisions actées

- **Schéma Supabase additif (`supabase/migration-v2.sql`)** : colonnes optionnelles ajoutées à `vocabulary` + 2 nouvelles tables préfixées `vocab_*` (`vocab_daily_activity`, `vocab_item_progress`) et 1 RPC `vocab_record_activity` (`security invoker`, `set search_path = public`) pour éviter toute collision avec `manga-reader` et garantir des incréments atomiques protégés par RLS.
- **Moteur SRS SM-2 maison (~50 lignes)** : 4 boutons (*À revoir / Difficile / Bien / Facile*), plancher `srs_ease >= 1.3`, plafond `srs_interval <= 365` jours, réinsertion intra-session sur *À revoir*, backfill idempotent des mots v1 et dérivation cohérente de `understanding` (`again` → `bad`, `interval < 6` → `medium`, `6..20` → `good`, `>= 21` → `perfect`).
- **3 modes de révision unifiés** : fusion de `Revision` et `Perfect` en une page unique `/revision` avec sélecteur 1 tap (*Classique* flashcard/saisie tolérante, *QCM rapide*, *Écoute* US/UK 1x/0.75x) et portée *À réviser* (`next_review_at <= now()`, qui laisse naturellement les anciens `perfect` à `+100 ans` hors file tout en faisant revenir les nouveaux `perfect` SM-2 à échéance) ou *Maîtrisés* (`understanding = 'perfect'`).
- **2 nouveaux modules curatés B1–C1** : *Phrasal verbs & Idioms* (avec ajout en 1 tap au lexique perso + détection doublons côté client, sans contrainte `UNIQUE` SQL risquée) et *Mini-drills de grammaire (pièges francophones)*, utilisant des IDs métier stables (`"pv-..."`, `"gr-..."`).
- **Design system & mobile-first** : suppression de `styled-components`, adoption de design tokens CSS (sombre raffiné par défaut + bascule clair/sombre sans FOUC) + CSS Modules Vite + `lucide-react`, bottom tab bar 4 onglets (*Accueil*, *Réviser*, *Pratiquer*, *Lexique*) masquée pendant les sessions actives, `100dvh`, inputs `>= 16px` (`autocorrect="off"`).
- **Tests unitaires ciblés** : ajout de `vitest` (`>= 3.2`, compatible Vite 7, logique pure uniquement, imports explicites `{ describe, it, expect }` compatibles `eslint.config.js`).
- **Cut de livraison explicite** : `migration-v2.sql` est 100 % additive et s'applique dans Supabase **avant** la bascule prod de la v2 (testée sur Preview Vercel via Git push, jamais `vercel deploy` sans accord), évitant du code dual-schema jetable.
- **Documentation avant commit** (`Site-internet/AGENTS.md`) : mettre à jour `README.md` dans la tâche qui introduit ou finalise une nouvelle procédure/commande (`T1` pour la migration, `T2` pour `npm test`, `T7` pour la revue finale de l'architecture v2).

## Architecture cible (aperçu)

- **Routes** :
  - `/login` : connexion Google épurée.
  - `/` : **Accueil** (tableau de bord du jour : mots dus, streak, objectif quotidien, CTA 1 tap, raccourci ajout rapide, accès paramètres discrets dans le header).
  - `/revision` : **Réviser** (sélection mode Classique/QCM/Écoute + portée À réviser/Maîtrisés + session plein écran sans bottom bar).
  - `/practice` : **Pratiquer** (hub Phrasal verbs & Idioms + Mini-drills de grammaire B1–C1).
  - `/vocabulary` : **Lexique** (cartes mobiles / tableau desktop, recherche, filtres chips, édition/suppression, bouton `+` vers modale/tiroir `WordModal`).
  - `/perfect` → redirection `<Navigate to="/revision?scope=perfect" replace />` ; `*` → redirection `<Navigate to="/" replace />`.
- **Schéma SQL (`supabase/migration-v2.sql`)** :
  - `vocabulary` (colonnes ajoutées `if not exists`) : `example_en text`, `example_fr text`, `notes text`, `srs_interval integer not null default 0 check (srs_interval >= 0)`, `srs_ease real not null default 2.5 check (srs_ease >= 1.3)`, `srs_reps integer not null default 0 check (srs_reps >= 0)`, `last_reviewed_at timestamptz`.
  - Garde `next_review_at` : `alter table vocabulary alter column next_review_at set default now();` + backfill idempotent `update vocabulary set next_review_at = coalesce(created_at, now()) where next_review_at is null;`.
  - Backfill SM-2 idempotent (`where srs_reps = 0 and last_reviewed_at is null` : `medium` → `reps=1, interval=3`, `good` → `reps=2, interval=7`, `perfect` → `reps=4, interval=30`).
  - Index préfixé : `create index if not exists vocab_idx_vocabulary_user_next_review on vocabulary (user_id, next_review_at);`.
  - `vocab_daily_activity` : `(user_id uuid not null default auth.uid() references auth.users(id) on delete cascade, activity_date date not null, reviews_count integer not null default 0 check (reviews_count >= 0), practice_count integer not null default 0 check (practice_count >= 0), primary key (user_id, activity_date))` + RLS `for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id)`.
  - `vocab_item_progress` : `(user_id uuid not null default auth.uid() references auth.users(id) on delete cascade, module text not null check (module in ('phrasal_verbs', 'grammar')), item_id text not null, status text not null default 'learning' check (status in ('learning', 'mastered')), attempts integer not null default 0 check (attempts >= 0), correct_count integer not null default 0 check (correct_count >= 0), last_practiced_at timestamptz not null default now(), primary key (user_id, module, item_id))` + RLS `for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id)`.
  - RPC `vocab_record_activity(p_date date, p_reviews integer default 0, p_practice integer default 0)` en `security invoker set search_path = public` (garde `if auth.uid() is null then raise exception ...`, vérifie `p_reviews >= 0 and p_practice >= 0`, `revoke all ... from public, anon; grant execute ... to authenticated;`).

---

## Tâches

### T1 — Script de migration SQL additif (`supabase/migration-v2.sql`)
- **Depends on** : none
- **Files** : `supabase/migration-v2.sql`, `README.md`
- **Shared resources** : base de données Supabase partagée avec `manga-reader` (application manuelle par l'utilisateur uniquement — jamais exécutée automatiquement par un agent), `README.md` (partagé avec `T2`).
- **Description** :
  - Écrire `supabase/migration-v2.sql` 100 % idempotent (`if not exists`, `create or replace`, `drop policy if exists` + `create policy`) :
    - Colonnes additives sur `vocabulary` avec contraintes `check` inline, défaut `now()` et backfill `next_review_at is null`, backfill SM-2 idempotent des mots v1 (sans modifier les `next_review_at` existants non nuls), index `vocab_idx_vocabulary_user_next_review`.
    - Tables `vocab_daily_activity` et `vocab_item_progress` avec RLS explicite `for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id)` (policies nommées `vocab_*`).
    - RPC `vocab_record_activity` en `security invoker set search_path = public`, garde `auth.uid() is not null`, validation `p_reviews is not null and p_practice is not null and p_reviews >= 0 and p_practice >= 0`, `revoke all ... from public, anon; grant execute ... to authenticated;`.
  - Ajouter en commentaire en tête de fichier les 3 requêtes SQL lecture seule à lancer avant exécution (colonnes `vocabulary`, absence de collision `vocab_*`, volume et `next_review_at is null`).
  - Documenter la procédure d'application de `supabase/migration-v2.sql` dans `README.md`.
- **Acceptance criteria** :
  - Aucune clause destructive (`drop table`, `drop column`, contrainte `unique` sur `vocabulary`).
  - Toutes les nouvelles tables, policies, index et fonctions sont préfixés `vocab_*` et protégés par RLS `authenticated` + `using`/`with check`.
  - Script idempotent si exécuté deux fois dans PostgreSQL.
- **Verification command** : relecture statique du SQL (`Get-Content supabase/migration-v2.sql`) puis validation manuelle dans Supabase SQL Editor au cut de livraison (section *Delivery cuts*).

### T2 — Socle technique, PWA, design tokens & logique pure testée
- **Depends on** : none
- **Files** : `package.json`, `package-lock.json`, `README.md`, `index.html`, `public/manifest.webmanifest`, `public/voc-192.png`, `public/voc-180.png`, `src/styles/tokens.css`, `src/styles/global.css`, `src/lib/srs.js`, `src/lib/answerCheck.js`, `src/lib/streak.js`, `src/lib/qcm.js`, `src/lib/categories.js`, `src/lib/prefs.js`, `src/lib/speech.js`, `src/lib/*.test.js`
- **Shared resources** : `package.json`, `index.html`, `localStorage` (`vocab_prefs_v1`), `README.md` (partagé avec `T1`).
- **Description** :
  - Retirer `styled-components`, installer `lucide-react` et `vitest` (`>= 3.2`, compatible Vite 7, en `devDependency`), ajouter `"test": "vitest run"` dans `package.json` et le documenter dans `README.md`.
  - Mettre à jour `index.html` (`lang="fr"`, `viewport-fit=cover`, icône `type="image/png"`, `manifest.webmanifest`, meta iOS `apple-mobile-web-app-*` + `apple-touch-icon`, script synchrone anti-FOUC `data-theme`, polices lisibles). Générer `public/voc-192.png` et `public/voc-180.png` à partir de `public/voc.png` (512×512) et créer `public/manifest.webmanifest`.
  - Créer `src/styles/tokens.css` (sombre raffiné par défaut + clair, échelle typographique, rayons, ombres, transitions, safe areas) et `src/styles/global.css`.
  - Implémenter les modules purs + tests Vitest (imports explicites `{ describe, it, expect }` depuis `'vitest'`) :
    - `srs.js` : SM-2 4 boutons (`again`, `hard`, `good`, `easy`), bornes `ease >= 1.3`, `interval <= 365`, dérivation `understanding` (`again`→`bad`, `<6`→`medium`, `6..20`→`good`, `>=21`→`perfect`), fallbacks legacy (`null`/v1).
    - `answerCheck.js` : normalisation casse/accents/espaces/ponctuation, variantes séparées par `/` ou `,`, tolérance Levenshtein proportionnelle (`dist <= 1` uniquement si `len >= 5`, `dist <= 2` si `len >= 9`, statuts `exact` / `close` / `wrong`).
    - `streak.js` : date locale `YYYY-MM-DD`, calcul streak courant (actif si aujourd'hui ou hier complété), rupture à J-2, statut objectif quotidien.
    - `qcm.js` : génération de 4 options uniques à partir du pool complet fourni (priorité même catégorie, zéro doublon de traduction, dégradation propre si `< 4` mots distincts).
    - `categories.js` : catégories de référence (incluant `"Phrasal verbs"` et `"Idioms"`) + fusion dynamique des catégories legacy déjà présentes en base.
    - `prefs.js` : lecture/écriture sûre `localStorage` (`theme`, `accent`: `en-US`|`en-GB`, `speechRate`: `1`|`0.75`, `dailyGoal`: défaut `15`).
    - `speech.js` : wrapper Web Speech API (`cancel()` avant `speak()`, sélection de voix US/UK avec `voiceschanged` et repli `utterance.lang`, détection de support navigateur, déclenchement synchrone iOS-safe).
- **Acceptance criteria** :
  - `styled-components` supprimé de `package.json` ; aucune collision CSS globale.
  - Les icônes PNG `180x180`, `192x192`, `512x512` et `manifest.webmanifest` existent avec des dimensions cohérentes.
  - Tous les tests Vitest passent (mots courts `in`/`on` refusés à distance 1, streak à 00h30 heure locale, QCM avec 2 mots, `again` remet `reps=0`).
  - Lint propre sur le nouveau code `src/lib` (les deux variables inutilisées héritées de `Perfect.jsx`/`AddWordForm.jsx` sont éliminées lors de leur suppression en `T3`).
- **Verification command** : `npm test && npx eslint src/lib && npm run build`

### T3 — Shell mobile-first, couche API Supabase, Login & Tableau de bord d'accueil
- **Depends on** : `T1` done, `T2` done
- **Files** : `src/main.jsx`, `src/App.jsx`, `src/lib/vocabApi.js`, `src/context/PrefsContext.jsx`, `src/components/AppShell.jsx`, `src/components/AppShell.module.css`, `src/components/Toast.jsx`, `src/components/Toast.module.css`, `src/components/SettingsDrawer.jsx`, `src/components/SettingsDrawer.module.css`, `src/pages/Login.jsx`, `src/pages/Login.module.css`, `src/pages/Home.jsx`, `src/pages/Home.module.css`, `src/pages/Practice.jsx` (stub minimal remplacé en `T6`) — et suppression des reliquats v1 remplacés (`src/pages/Perfect.jsx`, `src/components/AddWordForm.jsx`, `src/components/AddWordForm.css`, `src/components/Navbar.jsx`, `src/components/Navbar.css`, `src/pages/Login.css`, `src/App.css`, `src/index.css`)
- **Shared resources** : `src/App.jsx`, client `supabase`, `localStorage` (`vocab_prefs_v1`), port dev Vite (`5173`).
- **Description** :
  - Implémenter `src/lib/vocabApi.js` aligné sur le contrat SQL de `T1` : CRUD `vocabulary` (fetch paginé par blocs de 1 000 pour éviter la troncature PostgREST, `next_review_at` initialisé à `now()` à l'insertion), lecture `vocab_daily_activity` (30 derniers jours), appel tolérant à la RPC `vocab_record_activity` (erreur non bloquante pour la session), lecture/upsert `vocab_item_progress`.
  - Créer `PrefsContext` (synchronise `data-theme` et `<meta name="theme-color">` — séparer le hook `usePrefs` du composant Provider si nécessaire pour éviter tout warning `react-refresh/only-export-components`), `Toast` et `AppShell` (header compact, bottom tab bar 4 onglets sur mobile avec `env(safe-area-inset-bottom)`, navigation desktop sobre, masquage de la bottom bar pendant une session active, tiroir `SettingsDrawer` pour Thème / Accent / Vitesse / Objectif quotidien / Déconnexion).
  - Refondre `src/App.jsx` (routes `/login`, `/`, `/revision`, `/practice`, `/vocabulary`, redirect `/perfect` → `/revision?scope=perfect`, fallback `*` → `/`, état de chargement stylé), créer un stub minimal `src/pages/Practice.jsx` pour garantir le build avant `T6`, et supprimer les anciens fichiers v1 orphelins (y compris `Perfect.jsx` et `AddWordForm.jsx` qui bloquaient `eslint .`).
  - Refondre `Login.jsx` (écran centré propre sur mobile 320px+ et desktop).
  - Créer `Home.jsx` : carte héro « Révisions du jour » (nombre de mots dus + CTA 1 tap), anneau/barre d'objectif quotidien + streak, répartition par niveau de maîtrise (*À apprendre / En cours / Maîtrisé*), accès rapide *Pratiquer* et bouton `+ Ajouter un mot` (redirige vers `/vocabulary?add=1` en `T3`, puis branché directement sur `WordModal` en `T4`).
- **Acceptance criteria** :
  - Navigation fluide entre les 4 onglets sur mobile (`375px`) et desktop (`1280px`) sans débordement horizontal.
  - Bascule Clair/Sombre instantanée et persistée au rechargement sans flash.
  - `/perfect` redirige vers `/revision?scope=perfect` ; une URL inconnue redirige vers `/`.
  - `npm run lint` global passe désormais avec 0 erreur.
- **Verification command** : `npm test && npm run lint && npm run build`

### T4 — Lexique mobile-first & tiroir d'ajout/édition enrichi
- **Depends on** : `T3` done
- **Files** : `src/pages/Vocabulary.jsx`, `src/pages/Vocabulary.module.css`, `src/components/WordModal.jsx`, `src/components/WordModal.module.css`, `src/pages/Home.jsx` (suppression de `src/pages/Vocabulary.css`)
- **Shared resources** : table `vocabulary` (Supabase), `WordModal` (réutilisé depuis `Home.jsx` et `Vocabulary.jsx`).
- **Description** :
  - Créer `WordModal` (tiroir bottom-sheet sur mobile, modale centrée sur desktop) pour **ajouter et modifier** un mot : `english`, `french`, `category` (liste fusionnée officielle + legacy), `understanding`, `example_en` (optionnel), `example_fr` (optionnel), `notes` (optionnel). Ne plus forcer `.toLowerCase()` à la frappe ; trim propre à la sauvegarde ; `font-size: 16px` anti-zoom iOS ; toast de confirmation.
  - Refondre `Vocabulary.jsx` :
    - Recherche instantanée (anglais, français, exemple), filtres par chips (niveau de maîtrise + catégorie fusionnée + tri récent/alphabétique).
    - **Mobile** : cartes empilées lisibles (mot, traduction, phrase d'exemple si présente, badge maîtrise, catégorie, bouton audio US/UK, boutons Modifier / Supprimer avec confirmation).
    - **Desktop** : liste/table aérée cohérente avec les mêmes actions.
    - États explicites : chargement (skeletons), erreur avec bouton réessayer, état vide.
  - Brancher le raccourci `+ Ajouter un mot` de `Home.jsx` directement sur `WordModal` et supprimer `src/pages/Vocabulary.css`.
- **Acceptance criteria** :
  - Ajout, édition (incluant phrase d'exemple et notes) et suppression confirmée fonctionnent et mettent à jour l'état local immédiatement sans rechargement.
  - Aucune catégorie legacy existante en base ne disparaît des filtres ni du sélecteur d'édition.
  - Zéro scroll horizontal sur mobile `375px`.
- **Verification command** : `npm test && npm run lint && npm run build`

### T5 — Moteur de révision unifié (Classique, QCM rapide, Écoute)
- **Depends on** : `T3` done
- **Files** : `src/pages/Revision.jsx`, `src/pages/Revision.module.css`, `src/components/RevisionCard.jsx`, `src/components/RevisionCard.module.css` (suppression de `src/pages/Revision.css`)
- **Shared resources** : table `vocabulary`, RPC `vocab_record_activity`, `speechSynthesis`.
- **Description** :
  - Refondre `src/pages/Revision.jsx` (support du query param `?scope=perfect`) et charger le lexique complet de l'utilisateur afin d'alimenter le pool de distracteurs QCM (même si seuls 1–2 mots sont dus aujourd'hui).
  - **Écran pré-session** : sélecteur 3 modes (*Classique*, *QCM rapide*, *Écoute*), portée (*À réviser* = `next_review_at <= now()` vs *Maîtrisés* = `understanding = 'perfect'` + filtre catégorie optionnel), sens (*Mixte*, *EN → FR*, *FR → EN*), compteur de cartes prêtes, CTA *Commencer* (geste utilisateur qui débloque l'audio iOS en mode Écoute).
  - **Session active** (bottom tab bar masquée, header compact avec barre de progression et croix de sortie) :
    - *Classique* : toggle rapide *Flashcard* (retourner en 1 tap) ou *Saisie libre* (`autoCorrect="off"`, `autoCapitalize="none"`, `spellCheck={false}`, feedback `Exact !` / `Presque !` / `Correction`), affichage de `example_en`/`example_fr` et `notes` si présents + audio mot/phrase.
    - *QCM rapide* : 4 grands boutons tactiles (`>= 44px`), distracteurs piochés dans le **lexique complet** (priorité même catégorie), feedback couleur immédiat ; bascule propre en flashcard uniquement si le lexique complet contient `< 4` mots distincts.
    - *Écoute* : lecture déclenchée uniquement par geste utilisateur (« Écouter » / « Suivant » appelé synchroniquement avant tout `await`), contrôles `1x`/`0.75x` et `US`/`UK`, réponse en QCM ou saisie, bouton texte de secours si Web Speech indisponible.
    - **Notation SM-2 en 4 boutons** (*À revoir / Difficile / Bien / Facile*) affichant le prochain délai calculé (`Aujourd'hui`, `1j`, `6j`, etc.), raccourcis clavier desktop (`Espace`, `Entrée`, `1`–`4`).
    - Sur *À revoir* : mise à jour DB (`reps=0`, `understanding='bad'`, `next_review_at=now()`) **et** réinsertion de la carte 3 positions plus loin dans la session courante.
    - Appel `vocab_record_activity` (date locale) à chaque carte validée, et écran de bilan en fin de session.
  - Supprimer `src/pages/Revision.css`.
- **Acceptance criteria** :
  - Une carte notée *À revoir* réapparaît dans la même session au lieu de disparaître.
  - En mode QCM avec 2 mots dus aujourd'hui et >= 4 mots dans le lexique complet, le QCM propose bien 4 choix distincts.
  - Les anciens mots `perfect` (`next_review_at` à `+100 ans`) n'encombrent pas *À réviser* et apparaissent dans *Maîtrisés* ; les nouveaux mots `perfect` SM-2 reviennent à leur échéance (`<= 365j`).
- **Verification command** : `npm test && npm run lint && npm run build`

### T6 — Hub « Pratiquer » : Phrasal verbs & Idioms + Mini-drills de grammaire (B1–C1)
- **Depends on** : `T3` done
- **Files** : `src/data/phrasalVerbs.js`, `src/data/grammarDrills.js`, `src/data/content.test.js`, `src/pages/Practice.jsx`, `src/pages/Practice.module.css`, `src/components/PhrasalPractice.jsx`, `src/components/GrammarDrill.jsx`
- **Shared resources** : tables `vocabulary`, `vocab_item_progress`, RPC `vocab_record_activity`, `speechSynthesis`.
- **Description** :
  - Rédiger 2 packs de données curatés B1–C1 avec **IDs métier stables** (jamais d'index numériques) et `src/data/content.test.js` (unicité des IDs, champs requis, niveaux valides `B1`|`B2`|`C1`, `answerIndex` dans les bornes) :
    - `phrasalVerbs.js` : ~50 entrées B1–C1 (`id`, `expression`, `kind`: `phrasal_verb`|`idiom`, `level`, `french`, `example_en`, `example_fr`, `note`, `distractors`).
    - `grammarDrills.js` : ~48 questions B1–C1 réparties sur 6 thèmes pièges francophones (*Present Perfect vs Past Simple*, *For / Since / Ago*, *Prépositions*, *Faux amis*, *Conditionnels*, *Modaux & nuances*) avec `id`, `topic`, `level`, `prompt`, `choices`, `answerIndex`, `explanation_fr`.
  - Remplacer le stub `src/pages/Practice.jsx` par le hub complet avec filtre niveau (`Tous`, `B1`, `B2`, `C1`) :
    - **Phrasal verbs & Idioms** :
      - Mode *Explorer* : cartes claires avec niveau, phrase en contexte, audio EN, et bouton 1 tap **« + Mon lexique »** (charge `vocabulary.english` normalisé pour afficher « Déjà dans le lexique ✓ », verrou `addingIds` anti double-tap, insère avec `category: "Phrasal verbs"` ou `"Idioms"` + `example_en`/`example_fr` + `notes`).
      - Mode *Quiz* : séries courtes de `Math.min(8, pool.length)` questions en contexte (QCM), priorisant les items non vus ou en échec via `vocab_item_progress`, incrémentant `vocab_record_activity`.
    - **Mini-drills de grammaire** :
      - Choix d'un thème ou *Mix intelligent* : séries de `Math.min(8, pool.length)` questions (dégradation propre lorsqu'un couple thème + niveau contient `< 6` questions), priorisant les items non maîtrisés dans `vocab_item_progress`.
      - Feedback immédiat avec la règle courte en français (2 lignes max) + progression par thème + écran de bilan.
- **Acceptance criteria** :
  - `src/data/content.test.js` valide l'unicité des IDs et l'intégrité des deux packs curatés.
  - L'ajout en 1 tap depuis Phrasal verbs n'insère jamais de doublon lors d'un double-tap et passe immédiatement en « Déjà dans le lexique ✓ ».
  - Filtrer par thème + niveau (ex. *Faux amis* + `C1`) lance une série de taille adaptée sans boucle ni doublon ; la progression est persistée dans `vocab_item_progress` et incrémente `practice_count`.
- **Verification command** : `npm test && npm run lint && npm run build`

### T7 — Vérification visuelle mobile/desktop, audit PWA & documentation finale
- **Depends on** : `T4` done, `T5` done, `T6` done
- **Files** : `README.md` (et correctifs ciblés sur `src/**` uniquement si l'audit visuel/lint remonte un défaut)
- **Shared resources** : serveur `vite preview` (port `4173`), navigateur Playwright (`ui-tester`).
- **Description** :
  - Vérifier l'absence totale d'imports morts ou fichiers CSS/JS orphelins.
  - Lancer `vite preview` et exécuter un audit visuel via `ui-tester` (Playwright) en viewport mobile (`375×812`) et desktop (`1280×800`), en mode sombre et clair :
    - Vérifier `/login` en direct, et auditer les vues authentifiées (`/`, `/revision`, `/practice`, `/vocabulary`) en combinant strictement dans Playwright `page.addInitScript` (injection d'une session Supabase non expirée dans `localStorage` pour un e-mail présent dans `VITE_EMAILS_AUTORISES`) et `page.route` (stub des appels Auth + REST/RPC avec un jeu de données fictif — zéro backdoor dans `src/`, la validation live OAuth + BDD migrée relevant du Delivery Cut 1 ci-dessous).
    - Vérifier que `/manifest.webmanifest`, `/voc-192.png`, `/voc-180.png`, `/voc.png` répondent en `200 OK` avec les bons types MIME (non interceptés par le rewrite HTML).
  - Finaliser `README.md` (architecture v2 complète, commandes, procédure `migration-v2.sql`, notes PWA/iOS) conformément à la règle « Documentation avant commit » de `Site-internet/AGENTS.md`.
- **Acceptance criteria** :
  - `npm test`, `npm run lint` et `npm run build` passent avec 0 erreur et 0 warning.
  - Aucun débordement horizontal sur `375px` ; bottom tab bar masquée en session ; contrastes lisibles en mode sombre et clair ; manifeste et icônes servis en `200 OK` avec le bon MIME.
  - `README.md` reflète fidèlement la v2.
- **Verification command** : `npm test && npm run lint && npm run build` (+ audit `ui-tester` sur `vite preview` avec stub Playwright).

---

## Delivery cuts (points de livraison)

1. **Cut unique (avant bascule en production) — Application manuelle de `supabase/migration-v2.sql` + validation Preview Vercel** :
   - *Justification* : le front v2 s'appuie sur les colonnes SM-2/exemples et les tables `vocab_*` sans couche dual-schema jetable ; `migration-v2.sql` étant 100 % additive, elle doit être exécutée dans le SQL Editor Supabase **avant** le déploiement/test live de la v2 (la v1 en prod continue de fonctionner sans interruption entre-temps).
   - *Séquence de mise en ligne* :
     1. Exécuter les 3 requêtes lecture seule dans Supabase SQL Editor (voir *Questions ouvertes*).
     2. Exécuter `supabase/migration-v2.sql` dans Supabase SQL Editor (action manuelle utilisateur).
     3. Pousser la branche v2 sur GitHub pour déclencher automatiquement la **Preview Vercel** (ne jamais lancer `vercel deploy` via CLI sans accord explicite, conformément à `Site-internet/AGENTS.md`) et valider en conditions réelles sur smartphone (vrai OAuth Google, vraie BDD migrée, audio iOS mode Écoute, clavier mode Classique, ajout 1 tap Phrasal verbs, installation PWA + OAuth Google standalone).
     4. Merger sur `main` pour déployer en production.

---

## Risques et rollback

| Risque | Impact | Mitigation | Rollback |
|---|---|---|---|
| **Collision de table avec `manga-reader`** sur le projet Supabase partagé | Élevé | Préfixe strict `vocab_*` sur toutes nouvelles tables, index, policies et RPC + pré-vérification SQL `pg_tables` avant exécution | Aucune table existante modifiée (hors ajout additif de colonnes sur `vocabulary`) |
| **Données v1 inattendues** (`next_review_at` null, > 1 000 mots, catégories avec typos) | Moyen | Pré-vérification SQL, backfill `next_review_at is null` + SM-2 idempotent, fetch paginé dans `vocabApi.js`, fusion dynamique des catégories legacy | Les anciennes colonnes (`english`, `french`, `understanding`, `category`, `next_review_at`) restent intactes |
| **Bug front v2 après déploiement** | Moyen | Audit Playwright (`T7`) + validation complète sur Preview Vercel avant merge sur `main` | Revenir au déploiement v1 sur Vercel (`git revert` sur `main`) : la v1 reste 100 % compatible avec le schéma migré |
| **Web Speech API bloqué sur iOS Safari** | Moyen | Déclenchement synchrone sur geste utilisateur (`onClick`), `speechSynthesis.cancel()`, sélection de voix avec fallback texte | Mode Écoute affiche un bouton « Afficher le texte » de secours |
| **OAuth Google en PWA standalone iOS** | Faible/Moyen | `scope: "/"` et `redirectTo: window.location.origin` conservés ; test explicite sur iPhone en Preview | L'app reste pleinement utilisable dans Safari mobile même sans mode standalone |

---

## Questions ouvertes (vérifications pré-migration)

Aucune décision produit ne reste ouverte. Avant d'exécuter `supabase/migration-v2.sql` dans le SQL Editor Supabase (Cut 1), 3 faits live restent à confirmer par une lecture seule :
1. **Colonnes et defaults exacts de `vocabulary`** (en particulier si `next_review_at` a déjà un `default now()` ou peut contenir des `NULL`) :
   ```sql
   select column_name, data_type, is_nullable, column_default
   from information_schema.columns
   where table_schema = 'public' and table_name = 'vocabulary'
   order by ordinal_position;
   ```
2. **Liste des tables de `public`** (confirmer l'absence de toute table `vocab_*` côté `manga-reader`) :
   ```sql
   select tablename from pg_tables where schemaname = 'public' order by tablename;
   ```
3. **Volume actuel de `vocabulary` et présence éventuelle de `next_review_at is null`** :
   ```sql
   select count(*) as total, count(*) filter (where next_review_at is null) as null_next_review
   from vocabulary;
   ```
