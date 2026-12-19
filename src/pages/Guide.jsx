import { Link } from "react-router-dom";
import {
  BookOpen,
  Check,
  ChevronDown,
  Home,
  Layers,
  Sparkles,
  Users,
  UserRound,
} from "lucide-react";
import styles from "./Guide.module.css";

const TABS = [
  {
    to: "/",
    icon: Home,
    name: "Accueil",
    role: "Où j'en suis aujourd'hui",
    points: [
      "Combien de mots sont à réviser maintenant",
      "Votre série de jours et l'objectif du jour",
      "Un bouton pour lancer la révision et un ajout rapide",
    ],
    note: "Pas d'exercice ici : c'est un tableau de bord.",
    image: "/guide/accueil.png",
    alt: "Écran Accueil : mots à réviser, série et objectif du jour",
  },
  {
    to: "/vocabulary",
    icon: BookOpen,
    name: "Lexique",
    role: "Mes mots",
    points: [
      "Votre liste personnelle : ajouter, modifier, supprimer, chercher",
      "Chaque mot peut avoir une phrase d'exemple et une note",
      "Une fois les mots du pack TOEIC ajoutés, ils apparaissent ici comme les autres",
    ],
    note: "Chaque compte a son propre lexique : personne d'autre ne voit vos mots.",
    image: "/guide/lexique.png",
    alt: "Écran Lexique avec la liste des mots et leurs phrases d'exemple",
  },
  {
    to: "/revision",
    icon: Layers,
    name: "Réviser",
    role: "Mémoriser mes mots",
    points: [
      "Reprend uniquement les mots de votre Lexique",
      "Répétition espacée : les mots difficiles reviennent plus souvent",
      "4 modes : Classique, QCM rapide, Écoute et En contexte",
    ],
    note: "C'est l'onglet à ouvrir un peu chaque jour.",
    image: "/guide/reviser.png",
    alt: "Écran Réviser avec les quatre modes de révision",
  },
  {
    to: "/practice",
    icon: Sparkles,
    name: "Pratiquer",
    role: "Ateliers et tests",
    points: [
      "Exercices déjà prêts, les mêmes pour tout le monde",
      "Phrasal verbs & Idioms, Grammaire, examens blancs TOEIC",
      "Ne touche pas à votre Lexique, sauf si vous cliquez sur « Ajouter au lexique »",
    ],
    note: "À faire une ou deux fois par semaine pour se tester.",
    image: "/guide/pratiquer.png",
    alt: "Écran Pratiquer avec les onglets Phrasal & Idioms, Grammaire et TOEIC",
  },
];

const STEPS = [
  {
    title: "Remplir le Lexique",
    text: "Importez le Pack TOEIC (Pratiquer > TOEIC > « Ajouter tous les mots du pack TOEIC au lexique ») ou ajoutez vos propres mots dans le Lexique.",
  },
  {
    title: "Réviser un peu chaque jour",
    text: "Réviser > choisissez un mode > Commencer. Notez chaque carte : l'appli planifie la prochaine révision.",
  },
  {
    title: "Se tester avec Pratiquer",
    text: "Une fois par semaine : un examen blanc TOEIC ou une série de Grammaire. Les erreurs sont expliquées en français.",
  },
  {
    title: "Contrôler sur l'Accueil",
    text: "L'Accueil montre ce qui reste à faire aujourd'hui et garde votre série de jours.",
  },
];

const MODES = [
  {
    name: "Classique",
    text: "Flashcard (on retourne la carte) ou saisie libre, tolérante aux accents et aux petites fautes.",
  },
  {
    name: "QCM rapide",
    text: "4 choix à toucher, piochés dans votre lexique. Idéal sur téléphone.",
  },
  {
    name: "Écoute",
    text: "Le mot est lu à voix haute (accent US ou UK, vitesse normale ou lente) : on retrouve la traduction.",
  },
  {
    name: "En contexte",
    text: "Une phrase à trous tirée de la phrase d'exemple du mot : on choisit le mot qui manque. Seuls les mots dont l'exemple contient le mot sont proposés.",
  },
];

const WORKSHOPS = [
  {
    name: "Phrasal & Idioms",
    text: "50 expressions en contexte, avec audio, quiz rapide et ajout en 1 tap à votre Lexique.",
  },
  {
    name: "Grammaire",
    text: "Mini-séries sur les pièges classiques des francophones, avec explication immédiate.",
  },
  {
    name: "TOEIC",
    text: "5 examens fixes (toujours les mêmes questions) et 1 mix aléatoire, avec écoute (Parts 2, 3, 4) et lecture (Parts 5, 6, 7). Pour chacun : l'examen complet ou une seule partie. Les mots du pack TOEIC en sont la base. Pas de correction pendant l'examen, bilan complet à la fin.",
  },
];

const PERSONAL = [
  "Votre Lexique et vos phrases d'exemple",
  "Le planning de révision de chaque mot",
  "Votre série de jours et l'objectif du jour",
  "Votre progression dans Phrasal & Idioms et Grammaire",
];

const SHARED = [
  "Les questions de Phrasal & Idioms, Grammaire et TOEIC",
  "Le catalogue du Pack TOEIC (proposé à chacun, importé seulement si vous cliquez)",
];

const FAQ = [
  {
    q: "Si j'ajoute un mot dans le Lexique, le retrouve-t-on dans Pratiquer ?",
    a: "Non. Pratiquer propose des exercices déjà écrits. Vos mots apparaissent dans Réviser. En revanche, depuis le bilan d'un examen TOEIC ou depuis Phrasal & Idioms, vous pouvez ajouter un mot au Lexique en un tap.",
  },
  {
    q: "Pourquoi le mode « En contexte » ne propose pas tous mes mots ?",
    a: "Il a besoin d'une phrase d'exemple qui contient le mot (éventuellement conjugué). Sans exemple, ou si le mot n'y figure pas, il est simplement ignoré : un message sous les modes indique combien de mots sont utilisables. Pour en ajouter, modifiez le mot dans le Lexique et complétez sa phrase d'exemple.",
  },
  {
    q: "Le Pack TOEIC écrase-t-il mes mots ?",
    a: "Non. L'import n'ajoute que les mots absents de votre Lexique. Vous pouvez ensuite modifier ou supprimer chaque mot.",
  },
  {
    q: "Quelle différence entre les examens 1 à 5 et le mix aléatoire ?",
    a: "Les examens 1 à 5 contiennent toujours les mêmes questions (seul l'ordre est mélangé) : ils servent à se comparer d'une fois sur l'autre. Le mix aléatoire tire de nouvelles questions dans toute la banque, en commençant par celles que vous n'avez pas encore vues.",
  },
  {
    q: "L'écoute ne fonctionne pas, que faire ?",
    a: "L'audio est lu par la synthèse vocale de votre téléphone ou navigateur. Vérifiez que le son n'est pas coupé et que l'accent (US ou UK) est réglé dans les Paramètres. Si votre navigateur n'a pas de synthèse vocale, le texte de l'écoute est affiché à la place.",
  },
  {
    q: "Le meilleur score TOEIC est-il enregistré ?",
    a: "Oui, mais sur l'appareil utilisé (pas sur votre compte). Sur un autre téléphone, le compteur repart de zéro.",
  },
  {
    q: "Comment ajouter un mot à la main ?",
    a: "Lexique > Ajouter, ou l'ajout rapide depuis l'Accueil. Renseignez au minimum l'anglais et le français ; l'exemple et la note sont facultatifs mais utiles pour « En contexte ».",
  },
];

function Shot({ src, alt }) {
  return (
    <figure className={styles.shot}>
      <img
        src={src}
        alt={alt}
        width={390}
        height={844}
        loading="lazy"
        decoding="async"
        className={styles.shotImage}
      />
    </figure>
  );
}

export default function Guide() {
  return (
    <div className={styles.page}>
      <header className={styles.headerBlock}>
        <h1 className={styles.title}>Mode d&apos;emploi</h1>
        <p className={styles.subtitle}>
          Qui fait quoi dans Vocab, en deux minutes. Quatre onglets, un rôle chacun.
        </p>
      </header>

      <section className={styles.section} aria-labelledby="guide-tabs">
        <h2 id="guide-tabs" className={styles.sectionTitle}>
          Les 4 onglets
        </h2>
        <div className={styles.tabList}>
          {TABS.map((tab) => {
            const Icon = tab.icon;
            return (
              <article key={tab.name} className={styles.tabCard}>
                <div className={styles.tabText}>
                  <div className={styles.tabHead}>
                    <span className={styles.tabIcon} aria-hidden="true">
                      <Icon size={20} />
                    </span>
                    <div>
                      <h3 className={styles.tabName}>{tab.name}</h3>
                      <p className={styles.tabRole}>{tab.role}</p>
                    </div>
                  </div>
                  <ul className={styles.points}>
                    {tab.points.map((point) => (
                      <li key={point}>
                        <Check size={15} aria-hidden="true" />
                        <span>{point}</span>
                      </li>
                    ))}
                  </ul>
                  <p className={styles.tabNote}>{tab.note}</p>
                  <Link to={tab.to} className={styles.openLink}>
                    Ouvrir {tab.name}
                  </Link>
                </div>
                <Shot src={tab.image} alt={tab.alt} />
              </article>
            );
          })}
        </div>
      </section>

      <section className={styles.section} aria-labelledby="guide-steps">
        <h2 id="guide-steps" className={styles.sectionTitle}>
          Par où commencer ?
        </h2>
        <ol className={styles.steps}>
          {STEPS.map((step, index) => (
            <li key={step.title} className={styles.step}>
              <span className={styles.stepNumber} aria-hidden="true">
                {index + 1}
              </span>
              <div>
                <h3 className={styles.stepTitle}>{step.title}</h3>
                <p className={styles.stepText}>{step.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section className={styles.section} aria-labelledby="guide-modes">
        <h2 id="guide-modes" className={styles.sectionTitle}>
          Réviser : les 4 modes
        </h2>
        <div className={styles.split}>
          <dl className={styles.defList}>
            {MODES.map((mode) => (
              <div key={mode.name} className={styles.defItem}>
                <dt>{mode.name}</dt>
                <dd>{mode.text}</dd>
              </div>
            ))}
          </dl>
          <Shot
            src="/guide/en-contexte.png"
            alt="Carte du mode En contexte : une phrase à trous et quatre choix"
          />
        </div>
      </section>

      <section className={styles.section} aria-labelledby="guide-workshops">
        <h2 id="guide-workshops" className={styles.sectionTitle}>
          Pratiquer : 3 ateliers
        </h2>
        <div className={styles.split}>
          <dl className={styles.defList}>
            {WORKSHOPS.map((workshop) => (
              <div key={workshop.name} className={styles.defItem}>
                <dt>{workshop.name}</dt>
                <dd>{workshop.text}</dd>
              </div>
            ))}
          </dl>
          <div className={styles.shotPair}>
            <Shot
              src="/guide/toeic.png"
              alt="Onglet TOEIC : ajout du pack au lexique puis cinq examens fixes et un mix aléatoire"
            />
            <Shot
              src="/guide/toeic-examen.png"
              alt="Un examen TOEIC : examen complet ou une seule partie (écoute ou lecture)"
            />
          </div>
        </div>
      </section>

      <section className={styles.section} aria-labelledby="guide-scope">
        <h2 id="guide-scope" className={styles.sectionTitle}>
          Ce qui est à vous, ce qui est commun
        </h2>
        <div className={styles.scopeGrid}>
          <div className={styles.scopeCard}>
            <h3 className={styles.scopeTitle}>
              <UserRound size={17} aria-hidden="true" />
              Propre à votre compte
            </h3>
            <ul className={styles.plainList}>
              {PERSONAL.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
          <div className={styles.scopeCard}>
            <h3 className={styles.scopeTitle}>
              <Users size={17} aria-hidden="true" />
              Commun à tous
            </h3>
            <ul className={styles.plainList}>
              {SHARED.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section className={styles.section} aria-labelledby="guide-faq">
        <h2 id="guide-faq" className={styles.sectionTitle}>
          Questions fréquentes
        </h2>
        <div className={styles.faq}>
          {FAQ.map((item) => (
            <details key={item.q} className={styles.faqItem}>
              <summary>
                <span>{item.q}</span>
                <ChevronDown size={18} aria-hidden="true" />
              </summary>
              <p>{item.a}</p>
            </details>
          ))}
        </div>
      </section>
    </div>
  );
}
