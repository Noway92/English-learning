// Pack de vocabulaire issu de docs/TOEIC/TOEIC_Reading_Vocabulary_Grammar_Cheat_Sheet.pdf
// (connecteurs, structures, verbes business, noms et adjectifs).
// Les phrases d'exemple du PDF sont reprises telles quelles ; les autres sont rédigées
// pour contenir le mot (nécessaire au mode « En contexte »).
// Import 100 % optionnel : bouton « Importer le pack TOEIC » dans le Lexique.

export const TOEIC_CATEGORIES = Object.freeze({
  opposition: "TOEIC - Opposition",
  cause: "TOEIC - Cause & condition",
  addition: "TOEIC - Ajout & exemple",
  time: "TOEIC - Temps & autres liens",
  structures: "TOEIC - Structures",
  verbs: "TOEIC - Verbes business",
  nouns: "TOEIC - Noms & adjectifs",
});

const C = TOEIC_CATEGORIES;

// [english, french, category, example_en, example_fr, notes]
const ROWS = [
  // --- Opposition et concession -------------------------------------------
  ["whereas", "tandis que / alors que (contraste)", C.opposition, "Sales increased, whereas costs remained stable.", "Les ventes ont augmenté, tandis que les coûts sont restés stables.", "Introduit directement une proposition (sujet + verbe)."],
  ["while", "tandis que / alors que ; parfois « pendant que »", C.opposition, "While demand rose, supply remained limited.", "Alors que la demande augmentait, l'offre restait limitée.", "Introduit directement une proposition."],
  ["however", "cependant / toutefois", C.opposition, "The plan is ambitious. However, funding is limited.", "Le plan est ambitieux. Toutefois, le financement est limité.", "Peut commencer une phrase, suivi d'une virgule. Entre deux propositions : point ou point-virgule avant."],
  ["nevertheless", "néanmoins / malgré cela", C.opposition, "The deadline was tight. Nevertheless, we delivered.", "L'échéance était serrée. Néanmoins, nous avons livré.", "Même ponctuation que however."],
  ["even so", "malgré cela / quand même", C.opposition, "The offer is attractive. Even so, risks remain.", "L'offre est attractive. Malgré cela, des risques subsistent."],
  ["by contrast", "en revanche / par contraste", C.opposition, "The north grew; by contrast, the south declined.", "Le nord a progressé ; en revanche, le sud a reculé."],
  ["despite / in spite of", "malgré + nom ou verbe en -ing", C.opposition, "Despite the delay, the launch went ahead.", "Malgré le retard, le lancement a eu lieu.", "Suivi d'un nom ou d'un -ing : in spite of working late. Pour une proposition complète, utiliser although + sujet + verbe."],
  ["although / even though", "bien que + sujet + verbe", C.opposition, "Although costs increased, profits improved.", "Bien que les coûts aient augmenté, les bénéfices se sont améliorés.", "Suivi d'une proposition complète (sujet + verbe), jamais d'un simple nom."],

  // --- Cause, conséquence, condition ---------------------------------------
  ["therefore", "par conséquent / donc", C.cause, "The data was wrong; therefore, we revised the report.", "Les données étaient fausses ; par conséquent, nous avons révisé le rapport."],
  ["accordingly", "en conséquence (formel)", C.cause, "The policy changed. Accordingly, teams must adapt.", "La politique a changé. En conséquence, les équipes doivent s'adapter."],
  ["consequently", "par conséquent", C.cause, "The supplier was late; consequently, production stopped.", "Le fournisseur était en retard ; par conséquent, la production s'est arrêtée."],
  ["as a result", "en conséquence / de ce fait", C.cause, "Demand fell. As a result, the forecast was reduced.", "La demande a baissé. En conséquence, la prévision a été réduite."],
  ["otherwise", "sinon / faute de quoi", C.cause, "Submit it today; otherwise, it may be delayed.", "Remettez-le aujourd'hui ; sinon, il risque d'être retardé.", "Conséquence négative si la condition n'est pas remplie."],
  ["so that", "afin que / de sorte que + proposition", C.cause, "We revised the process so that errors could be avoided.", "Nous avons révisé le processus afin d'éviter les erreurs.", "Suivi d'une proposition (sujet + verbe)."],
  ["in order to", "afin de + base verbale", C.cause, "We automated the process in order to save time.", "Nous avons automatisé le processus afin de gagner du temps.", "Suivi d'un verbe à la base verbale (pas de sujet)."],
  ["owing to / due to", "en raison de + nom", C.cause, "The event was postponed owing to bad weather.", "L'événement a été reporté en raison du mauvais temps.", "Suivi d'un nom, jamais d'une proposition."],
  ["because / since", "parce que / puisque + proposition", C.cause, "The shipment was delayed because documents were missing.", "L'expédition a été retardée parce qu'il manquait des documents.", "Suivi d'une proposition (because of + nom)."],
  ["provided that", "à condition que", C.cause, "Local approval is possible provided that no exception applies.", "Une approbation locale est possible à condition qu'aucune exception ne s'applique."],
  ["unless", "à moins que / sauf si", C.cause, "The order will be cancelled unless payment is received.", "La commande sera annulée à moins que le paiement ne soit reçu.", "Condition future : présent après unless, pas will."],

  // --- Ajout, exemple ------------------------------------------------------
  ["moreover / furthermore", "de plus / en outre", C.addition, "Moreover, the new system is easier to use.", "De plus, le nouveau système est plus facile à utiliser."],
  ["in addition", "en outre / de plus", C.addition, "In addition, managers must attend the briefing.", "En outre, les responsables doivent assister à la réunion d'information."],
  ["for instance / for example", "par exemple", C.addition, "Several markets, for instance Japan, have grown.", "Plusieurs marchés, par exemple le Japon, ont progressé."],
  ["in particular", "en particulier", C.addition, "The change affects logistics, in particular regional teams.", "Le changement concerne la logistique, en particulier les équipes régionales."],
  ["similarly / likewise", "de même / pareillement", C.addition, "Similarly, the sales team has adopted the new tool.", "De même, l'équipe commerciale a adopté le nouvel outil.", "Exprime une similitude."],

  // --- Temps et autres liens -----------------------------------------------
  ["meanwhile", "pendant ce temps / entre-temps", C.time, "The finance team is reviewing the contract; meanwhile, the legal team is drafting the amendment.", "L'équipe financière examine le contrat ; pendant ce temps, l'équipe juridique rédige l'avenant.", "Deux actions se déroulent au même moment."],
  ["in the meantime", "dans l'intervalle / en attendant", C.time, "The new printer arrives next week. In the meantime, please use the one on the second floor.", "La nouvelle imprimante arrive la semaine prochaine. En attendant, utilisez celle du deuxième étage.", "Période d'attente avant une prochaine étape."],
  ["instead", "à la place / plutôt", C.time, "We chose to train our staff instead of hiring new people.", "Nous avons choisi de former notre personnel plutôt que d'embaucher.", "Introduit une alternative."],
  ["rather than", "plutôt que", C.time, "The company chose to renegotiate rather than terminate the contract.", "L'entreprise a choisi de renégocier plutôt que de résilier le contrat.", "Compare deux choix ou actions."],
  ["regardless of / irrespective of", "indépendamment de / quel que soit", C.time, "All staff must attend, regardless of their job title.", "Tout le personnel doit assister, quel que soit son intitulé de poste.", "Suivi d'un nom ou groupe nominal. Irrespective of est plus formel."],
  ["in advance", "à l'avance", C.time, "Payment must be made in advance.", "Le paiement doit être effectué à l'avance."],
  ["so far", "jusqu'à présent", C.time, "So far, the project has stayed within budget.", "Jusqu'à présent, le projet est resté dans le budget.", "Décrit une situation jusqu'à maintenant (souvent Present Perfect)."],
  ["eventually", "finalement / à terme", C.time, "The project was delayed, but it was eventually completed in March.", "Le projet a pris du retard, mais il a finalement été terminé en mars.", "Faux ami : ne signifie pas « éventuellement » (= possibly)."],
  ["prior to", "avant / antérieurement à", C.time, "Prior to the launch, all teams were informed.", "Avant le lancement, toutes les équipes ont été informées."],
  ["as of / effective", "à compter du / prenant effet", C.time, "The new policy is effective as of June 1.", "La nouvelle politique prend effet à compter du 1er juin."],
  ["by close of business", "avant la fin de la journée ouvrée", C.time, "Please reply by close of business Friday.", "Merci de répondre avant la fin de la journée vendredi."],

  // --- Structures grammaticales -------------------------------------------
  ["without + noun / -ing", "sans + nom ou -ing", C.structures, "The team finished the audit without compromising quality.", "L'équipe a terminé l'audit sans compromettre la qualité.", "Après without : nom ou gérondif (-ing), pas d'infinitif avec to."],
  ["neither A nor B", "ni A ni B", C.structures, "Neither the director nor the employees are available.", "Ni le directeur ni les employés ne sont disponibles.", "Le verbe s'accorde avec le sujet le plus proche : Neither the employees nor the director is available."],
  ["either A or B", "soit A soit B", C.structures, "Either the manager or the assistants are attending.", "Soit le responsable, soit les assistants seront présents.", "Même accord de proximité que neither… nor."],
  ["no sooner had + subject + past participle + than", "à peine… que", C.structures, "No sooner had the meeting started than the alarm went off.", "À peine la réunion avait-elle commencé que l'alarme s'est déclenchée.", "Inversion après No sooner placé en tête de phrase."],
  ["hardly had / scarcely had + subject + past participle + when", "à peine… que (deux événements très rapprochés)", C.structures, "Hardly had we arrived when the presentation began.", "À peine étions-nous arrivés que la présentation a commencé.", "Inversion ; suivi de when (et non than)."],
  ["had + subject + past participle", "si… (conditionnel passé inversé)", C.structures, "Had we known, we would have acted sooner.", "Si nous avions su, nous aurions agi plus tôt.", "Équivaut à If + past perfect, … would have + participe passé."],
  ["request / recommend that + subject + base verb", "demander / recommander que (subjonctif)", C.structures, "They requested that the plan be revised.", "Ils ont demandé que le plan soit révisé.", "Subjonctif anglais formel : base verbale sans -s."],
  ["only after", "ce n'est qu'après que", C.structures, "Only after the audit will the board decide.", "Ce n'est qu'après l'audit que le conseil décidera.", "Only after en tête entraîne l'inversion dans la principale."],
  ["be responsible for + noun / -ing", "être responsable de", C.structures, "She is responsible for coordinating the project.", "Elle est responsable de la coordination du projet."],
  ["be capable of + noun / -ing", "être capable de", C.structures, "She is capable of managing several teams.", "Elle est capable de gérer plusieurs équipes."],
  ["look forward to + noun / -ing", "avoir hâte de", C.structures, "We look forward to hearing from you.", "Nous avons hâte d'avoir de vos nouvelles.", "Ici, to est une préposition : on met un nom ou un -ing."],
  ["be committed to + noun / -ing", "s'engager à", C.structures, "The company is committed to reducing waste.", "L'entreprise s'engage à réduire les déchets."],
  ["be subject to + noun", "être soumis à", C.structures, "The forecast is subject to change.", "La prévision est susceptible de changer."],
  ["be entitled to + noun / base verb", "avoir droit à", C.structures, "Employees are entitled to receive reimbursement.", "Les employés ont droit à un remboursement."],
  ["prevent someone from + -ing", "empêcher quelqu'un de", C.structures, "The policy prevents suppliers from changing terms.", "La politique empêche les fournisseurs de modifier les conditions.", "Toujours from + -ing."],
  ["allow someone to + base verb", "permettre à quelqu'un de", C.structures, "The agreement allows customers to reschedule.", "L'accord permet aux clients de reprogrammer."],
  ["make / let someone + base verb", "obliger à / laisser (+ base verbale)", C.structures, "The policy makes teams report monthly.", "La politique oblige les équipes à rendre compte chaque mois.", "Après make / let : base verbale sans to."],
  ["be expected to + base verb", "être censé", C.structures, "Managers are expected to attend.", "Les responsables sont censés y assister."],
  ["be likely / unlikely to + base verb", "être susceptible / peu susceptible de", C.structures, "Costs are likely to increase.", "Les coûts vont probablement augmenter."],
  ["succeed in + -ing", "réussir à", C.structures, "The team succeeded in reducing costs.", "L'équipe a réussi à réduire les coûts."],
  ["consider / avoid / postpone + -ing", "envisager / éviter / reporter de", C.structures, "We are considering changing suppliers.", "Nous envisageons de changer de fournisseur.", "Ces verbes sont suivis d'un -ing, pas de to + infinitif."],

  // --- Verbes business -----------------------------------------------------
  ["to submit", "soumettre / transmettre", C.verbs, "Please submit your expense report by Friday.", "Merci de transmettre votre note de frais d'ici vendredi."],
  ["to approve", "approuver", C.verbs, "The director will approve the budget next week.", "Le directeur approuvera le budget la semaine prochaine."],
  ["to reimburse", "rembourser", C.verbs, "The company will reimburse all travel expenses.", "L'entreprise remboursera tous les frais de déplacement."],
  ["to incur a cost", "engager / supporter un coût", C.verbs, "The department incurred a cost of $5,000 during the move.", "Le service a supporté un coût de 5 000 $ lors du déménagement."],
  ["to comply with", "se conformer à", C.verbs, "All suppliers must comply with the new safety rules.", "Tous les fournisseurs doivent se conformer aux nouvelles règles de sécurité."],
  ["to meet a deadline", "respecter une échéance", C.verbs, "Our team always manages to meet a deadline.", "Notre équipe réussit toujours à respecter une échéance."],
  ["to take over", "reprendre / prendre en charge", C.verbs, "Ms. Lee will take over the project next month.", "Mme Lee reprendra le projet le mois prochain."],
  ["to roll out", "déployer", C.verbs, "The company plans to roll out the new software in June.", "L'entreprise prévoit de déployer le nouveau logiciel en juin."],
  ["to streamline", "rationaliser", C.verbs, "We streamlined the approval process.", "Nous avons rationalisé le processus d'approbation."],
  ["to oversee", "superviser", C.verbs, "She oversees the entire supply chain.", "Elle supervise toute la chaîne d'approvisionnement."],
  ["to mitigate", "atténuer / réduire", C.verbs, "New controls will mitigate the risk of delays.", "De nouveaux contrôles réduiront le risque de retards."],
  ["to retain", "conserver / fidéliser", C.verbs, "The firm offers bonuses to retain key employees.", "L'entreprise propose des primes pour fidéliser ses employés clés."],
  ["to exceed a target", "dépasser un objectif", C.verbs, "Our team exceeded a target set by management.", "Notre équipe a dépassé un objectif fixé par la direction."],
  ["to fall short of", "ne pas atteindre", C.verbs, "Revenue fell short of expectations.", "Le chiffre d'affaires n'a pas atteint les attentes."],
  ["to postpone", "reporter", C.verbs, "The meeting was postponed until Monday.", "La réunion a été reportée à lundi.", "Suivi d'un -ing : postpone + -ing."],
  ["to cease", "cesser", C.verbs, "The factory will cease production in December.", "L'usine cessera sa production en décembre."],
  ["to grant", "accorder", C.verbs, "The manager granted me two extra days of leave.", "Le responsable m'a accordé deux jours de congé supplémentaires."],
  ["to be eligible", "être éligible", C.verbs, "Only full-time staff are eligible for the bonus.", "Seul le personnel à temps plein est éligible à la prime.", "Construction : be eligible for + nom."],
  ["to disclose", "divulguer / communiquer", C.verbs, "Employees may not disclose confidential information.", "Les employés ne doivent pas divulguer d'informations confidentielles."],
  ["to be liable for", "être responsable de", C.verbs, "The contractor is liable for any damage.", "L'entrepreneur est responsable de tout dommage."],
  ["to negotiate", "négocier", C.verbs, "We negotiated a better price with the supplier.", "Nous avons négocié un meilleur prix avec le fournisseur."],
  ["to amend", "modifier (un contrat)", C.verbs, "Both parties agreed to amend the contract.", "Les deux parties ont accepté de modifier le contrat."],
  ["to renew", "renouveler", C.verbs, "Customers can renew their subscription online.", "Les clients peuvent renouveler leur abonnement en ligne."],
  ["to terminate", "résilier / mettre fin à", C.verbs, "Either party may terminate the agreement with 30 days' notice.", "Chaque partie peut résilier l'accord avec un préavis de 30 jours."],
  ["to allocate", "allouer / affecter", C.verbs, "Funds were allocated to the marketing team.", "Des fonds ont été alloués à l'équipe marketing."],
  ["to forecast", "prévoir / faire une prévision", C.verbs, "Analysts forecast a 3% rise in demand.", "Les analystes prévoient une hausse de la demande de 3 %."],
  ["to warrant", "justifier / mériter", C.verbs, "The results warrant further investigation.", "Les résultats justifient une enquête plus poussée."],
  ["to clarify", "clarifier", C.verbs, "Could you clarify the terms of payment?", "Pourriez-vous clarifier les conditions de paiement ?"],

  // --- Noms et adjectifs ---------------------------------------------------
  ["lead time", "délai d'approvisionnement", C.nouns, "The lead time for imported parts is three weeks.", "Le délai d'approvisionnement des pièces importées est de trois semaines."],
  ["shipment", "expédition / livraison", C.nouns, "The shipment arrived two days late.", "L'expédition est arrivée avec deux jours de retard."],
  ["shortage", "pénurie / manque", C.nouns, "A shortage of skilled workers slowed production.", "Une pénurie de main-d'œuvre qualifiée a ralenti la production."],
  ["supply chain", "chaîne d'approvisionnement", C.nouns, "The pandemic disrupted the global supply chain.", "La pandémie a perturbé la chaîne d'approvisionnement mondiale."],
  ["supplier", "fournisseur", C.nouns, "We chose a new supplier for our packaging.", "Nous avons choisi un nouveau fournisseur pour nos emballages."],
  ["subcontractor", "sous-traitant", C.nouns, "The subcontractor completed the wiring last week.", "Le sous-traitant a terminé le câblage la semaine dernière."],
  ["expenditure", "dépense", C.nouns, "Annual expenditure on training has doubled.", "Les dépenses annuelles de formation ont doublé."],
  ["threshold", "seuil", C.nouns, "Any expense above this threshold requires approval.", "Toute dépense au-dessus de ce seuil nécessite une approbation."],
  ["approval", "approbation", C.nouns, "The project cannot start without approval from the board.", "Le projet ne peut pas démarrer sans l'approbation du conseil."],
  ["requirement", "exigence", C.nouns, "Fluency in English is a requirement for this position.", "La maîtrise de l'anglais est une exigence pour ce poste."],
  ["compliance", "conformité", C.nouns, "Compliance with safety rules is mandatory.", "Le respect des règles de sécurité est obligatoire."],
  ["discrepancy", "écart / incohérence", C.nouns, "We found a discrepancy between the invoice and the delivery note.", "Nous avons trouvé un écart entre la facture et le bon de livraison."],
  ["reimbursement", "remboursement", C.nouns, "Reimbursement usually takes two weeks.", "Le remboursement prend généralement deux semaines."],
  ["eligibility", "éligibilité", C.nouns, "Eligibility for the bonus depends on seniority.", "L'éligibilité à la prime dépend de l'ancienneté."],
  ["commitment", "engagement", C.nouns, "The company's commitment to quality is well known.", "L'engagement de l'entreprise envers la qualité est bien connu."],
  ["assumption", "hypothèse", C.nouns, "The forecast is based on a cautious assumption.", "La prévision repose sur une hypothèse prudente."],
  ["compelling", "convaincant", C.nouns, "She made a compelling case for investing in training.", "Elle a présenté un argument convaincant pour investir dans la formation."],
  ["impartial", "impartial", C.nouns, "An impartial expert reviewed the dispute.", "Un expert impartial a examiné le litige."],
  ["duly", "dûment / comme il se doit", C.nouns, "The documents were duly signed and returned.", "Les documents ont été dûment signés et renvoyés."],
  ["ongoing", "en cours", C.nouns, "The ongoing negotiations may last until June.", "Les négociations en cours pourraient durer jusqu'en juin."],
  ["upcoming", "à venir", C.nouns, "Please prepare for the upcoming audit.", "Merci de vous préparer pour l'audit à venir."],
  ["at short notice", "dans un très court délai", C.nouns, "The training was cancelled at short notice.", "La formation a été annulée au dernier moment."],
  ["subject to availability", "sous réserve de disponibilité", C.nouns, "Upgrades are offered subject to availability.", "Les surclassements sont proposés sous réserve de disponibilité."],
  ["in writing", "par écrit", C.nouns, "Please confirm your request in writing.", "Merci de confirmer votre demande par écrit."],
];

export const TOEIC_PACK = Object.freeze(
  ROWS.map(([english, french, category, example_en, example_fr, notes]) => ({
    english,
    french,
    category,
    example_en,
    example_fr,
    notes: notes ?? "",
  }))
);

export function normalizePackKey(english) {
  return String(english ?? "").trim().toLowerCase();
}

export function findPackEntry(english) {
  const key = normalizePackKey(english);
  return TOEIC_PACK.find((entry) => normalizePackKey(entry.english) === key);
}
