# Plan : Pack TOEIC, mode « En contexte », examens blancs et mode d'emploi

- **Convention** : plan simple dans `docs/plans/` (comme le plan v2).
- **Niveau de risque** : standard (plusieurs fichiers, aucun changement de schéma SQL, aucune écriture en base hors action explicite de l'utilisateur dans l'app).
- **Source** : `docs/TOEIC/TOEIC_Reading_Vocabulary_Grammar_Cheat_Sheet.pdf` (connecteurs, structures, verbes business, noms/adjectifs).

## Rôle de chaque onglet (inchangé : 4 onglets)

| Onglet | Rôle |
|---|---|
| Accueil | Où j'en suis aujourd'hui |
| Lexique | Mes mots (personnels, par compte) |
| Réviser | Mémoriser mes mots (SM-2) : Classique, QCM, Écoute et **En contexte** (nouveau) |
| Pratiquer | Ateliers et tests communs : Phrasal verbs, Grammaire et **TOEIC** (nouveau) |

## Décisions

1. **Import du PDF = pack optionnel dans le Lexique** (`src/data/toeicPack.js`, 108 entrées avec phrase d'exemple + note). Bouton « Importer » dans `/vocabulary` : insertion dans le compte **connecté** (RLS), doublons ignorés. Aucune écriture SQL faite à la main, aucun `user_id` en dur.
2. **Mode « En contexte »** (`src/lib/cloze.js`) : phrase à trous construite à partir de `example_en` (le mot, éventuellement conjugué, est masqué), 4 choix tirés du lexique de l'utilisateur, notation SM-2 comme les autres modes. Les mots dont l'exemple ne contient pas le mot sont simplement exclus (compteur affiché).
3. **Examens blancs TOEIC** (`src/data/toeicExam.js`, `src/lib/toeicExam.js`, `src/components/ToeicExam.jsx`) : Part 5 (phrases), Part 6 (e-mails/mémos à trous), Part 7 (courts textes). Pas de correction pendant l'examen, chrono optionnel, bilan par part, erreurs expliquées en français, ajout au lexique en 1 tap. Meilleur score en `localStorage` (pas de nouvelle table : la contrainte `vocab_item_progress.module` n'accepte que `phrasal_verbs` / `grammar`).
4. **Mode d'emploi** : page `/guide` (hors barre d'onglets, bouton `?` dans l'en-tête), captures d'écran réalisées avec Playwright sur des données fictives (aucun compte réel, aucun secret) dans `public/guide/`.

## Évolution (2026-12-19) : TOEIC complet

Décisions de l'utilisateur après la première livraison :
- Le pack TOEIC se trouve **dans l'onglet TOEIC** (« Ajouter tous les mots du pack TOEIC au lexique »), plus dans le Lexique.
- L'onglet TOEIC propose **6 TOEIC à interface identique** : Examen 1 à 5 (contenu fixe, ordre mélangé) et Mix aléatoire ; pour chacun, examen complet ou une seule partie.
- Ajout de l'**écoute** (Parts 2, 3, 4 ; pas de Part 1) via la synthèse vocale du navigateur, avec les mots du pack comme base de tous les examens.
- Banque écrite pour 5 examens disjoints de 44 questions : P2 6, P3 2 scripts, P4 2 scripts, P5 12, P6 2 textes, P7 2 documents.

## Hors périmètre

- Pas d'upload de PDF dans le site, pas d'API LLM.
- Pas de migration SQL.
- Pas de table d'historique d'examens.

## Vérification

`npm run lint`, `npm test`, `npm run build`, puis parcours Playwright (données fictives) : Réviser > En contexte, Pratiquer > TOEIC, Lexique > import du pack, `/guide`.

