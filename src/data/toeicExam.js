// Examens blancs TOEIC Reading, construits autour du vocabulaire et des structures du
// cheat sheet (docs/TOEIC). `word` relie une question à une entrée de `toeicPack.js`
// (ajout au lexique en 1 tap depuis le bilan).

export const TOEIC_PART_LABELS = Object.freeze({
  5: "Part 5 · Phrases à compléter",
  6: "Part 6 · Textes à compléter",
  7: "Part 7 · Compréhension",
});

export const TOEIC_PART5 = [
  {
    id: "t5-01",
    prompt: "Sales increased in Asia, ___ they remained flat in Europe.",
    choices: ["whereas", "despite", "therefore", "unless"],
    answerIndex: 0,
    explanation_fr:
      "Whereas (tandis que) exprime un contraste entre deux propositions complètes. Despite demande un nom ou un -ing, therefore et unless n'ont pas le bon sens.",
    word: "whereas",
  },
  {
    id: "t5-02",
    prompt: "___ the heavy rain, the outdoor event went ahead as planned.",
    choices: ["Despite", "Although", "However", "Whereas"],
    answerIndex: 0,
    explanation_fr:
      "Suivi d'un groupe nominal (the heavy rain), on emploie despite. Although et whereas exigent sujet + verbe.",
    word: "despite / in spite of",
  },
  {
    id: "t5-03",
    prompt: "___ the budget was reduced, the team completed the project on time.",
    choices: ["Although", "Despite", "In spite of", "Owing to"],
    answerIndex: 0,
    explanation_fr:
      "Une proposition complète (the budget was reduced) se construit avec although. Despite, in spite of et owing to sont suivis d'un nom ou d'un -ing.",
    word: "although / even though",
  },
  {
    id: "t5-04",
    prompt: "The shipment was delayed; ___, the customer asked for a refund.",
    choices: ["consequently", "whereas", "unless", "although"],
    answerIndex: 0,
    explanation_fr:
      "Consequently (par conséquent) relie une cause à sa conséquence. Il peut suivre un point-virgule et être suivi d'une virgule.",
    word: "consequently",
  },
  {
    id: "t5-05",
    prompt: "Submit the form by Friday; ___, your request may not be processed.",
    choices: ["otherwise", "moreover", "meanwhile", "similarly"],
    answerIndex: 0,
    explanation_fr:
      "Otherwise (sinon) annonce la conséquence négative si la condition n'est pas remplie.",
    word: "otherwise",
  },
  {
    id: "t5-06",
    prompt: "The order will be cancelled ___ payment is received by Monday.",
    choices: ["unless", "provided that", "so that", "whereas"],
    answerIndex: 0,
    explanation_fr:
      "Unless = à moins que / sauf si, suivi du présent pour une condition future. Provided that inverserait le sens de la phrase.",
    word: "unless",
  },
  {
    id: "t5-07",
    prompt: "Local approval is possible ___ no exception applies.",
    choices: ["provided that", "unless", "despite", "however"],
    answerIndex: 0,
    explanation_fr:
      "Provided that = à condition que. Despite et however ne peuvent pas introduire cette proposition ; unless donnerait un sens illogique ici.",
    word: "provided that",
  },
  {
    id: "t5-08",
    prompt: "We revised the process ___ errors could be avoided.",
    choices: ["so that", "in order to", "despite", "due to"],
    answerIndex: 0,
    explanation_fr:
      "So that introduit une proposition avec son propre sujet (errors could be avoided). In order to est suivi d'une base verbale sans sujet.",
    word: "so that",
  },
  {
    id: "t5-09",
    prompt: "We automated the invoicing ___ save time.",
    choices: ["in order to", "so that", "because", "although"],
    answerIndex: 0,
    explanation_fr:
      "In order to + base verbale exprime le but quand le sujet reste le même.",
    word: "in order to",
  },
  {
    id: "t5-10",
    prompt: "The event was postponed ___ bad weather.",
    choices: ["owing to", "because", "although", "so that"],
    answerIndex: 0,
    explanation_fr:
      "Owing to / due to sont suivis d'un nom (bad weather). Because exigerait une proposition (because of + nom).",
    word: "owing to / due to",
  },
  {
    id: "t5-11",
    prompt: "The north grew; ___, the south declined.",
    choices: ["by contrast", "in addition", "therefore", "as a result"],
    answerIndex: 0,
    explanation_fr:
      "By contrast (en revanche) marque l'opposition entre deux situations.",
    word: "by contrast",
  },
  {
    id: "t5-12",
    prompt: "The new system is cheaper. ___, it is easier to use.",
    choices: ["Moreover", "Otherwise", "Nevertheless", "Whereas"],
    answerIndex: 0,
    explanation_fr:
      "Les deux phrases vont dans le même sens : on ajoute un argument avec moreover (de plus). Nevertheless et otherwise changeraient le sens.",
    word: "moreover / furthermore",
  },
  {
    id: "t5-13",
    prompt:
      "The finance team is reviewing the contract. ___, the legal team is preparing the amendments.",
    choices: ["Meanwhile", "Instead", "Otherwise", "Therefore"],
    answerIndex: 0,
    explanation_fr:
      "Meanwhile (pendant ce temps) indique deux actions simultanées.",
    word: "meanwhile",
  },
  {
    id: "t5-14",
    prompt:
      "The new printer arrives next week. ___, please use the one on the second floor.",
    choices: ["In the meantime", "Nevertheless", "Whereas", "Consequently"],
    answerIndex: 0,
    explanation_fr:
      "In the meantime (en attendant) désigne la période d'attente avant la prochaine étape.",
    word: "in the meantime",
  },
  {
    id: "t5-15",
    prompt: "All staff must attend the briefing, ___ of their job title.",
    choices: ["regardless", "despite", "instead", "whereas"],
    answerIndex: 0,
    explanation_fr:
      "Regardless of + nom = quel que soit / indépendamment de. La préposition of est déjà dans la phrase.",
    word: "regardless of / irrespective of",
  },
  {
    id: "t5-16",
    prompt: "Please book your tickets ___ to secure a discount.",
    choices: ["in advance", "in particular", "so far", "at short notice"],
    answerIndex: 0,
    explanation_fr:
      "In advance = à l'avance. At short notice veut dire dans un très court délai, ce qui contredit l'idée d'anticiper.",
    word: "in advance",
  },
  {
    id: "t5-17",
    prompt: "___ the launch, all teams were informed of the new schedule.",
    choices: ["Prior to", "Although", "Unless", "Meanwhile"],
    answerIndex: 0,
    explanation_fr:
      "Prior to = avant (préposition, suivie d'un nom). Although et unless demandent une proposition.",
    word: "prior to",
  },
  {
    id: "t5-18",
    prompt: "She is responsible ___ coordinating the project.",
    choices: ["for", "to", "of", "with"],
    answerIndex: 0,
    explanation_fr: "On dit be responsible for + nom ou -ing.",
    word: "be responsible for + noun / -ing",
  },
  {
    id: "t5-19",
    prompt: "We look forward ___ from you soon.",
    choices: ["to hearing", "to hear", "hearing", "for hearing"],
    answerIndex: 0,
    explanation_fr:
      "Dans look forward to, to est une préposition : elle est suivie d'un nom ou d'un -ing, jamais de la base verbale.",
    word: "look forward to + noun / -ing",
  },
  {
    id: "t5-20",
    prompt: "The company is committed ___ waste by 20%.",
    choices: ["to reducing", "to reduce", "in reducing", "reduce"],
    answerIndex: 0,
    explanation_fr: "Be committed to + nom ou -ing (to est une préposition).",
    word: "be committed to + noun / -ing",
  },
  {
    id: "t5-21",
    prompt: "The policy prevents suppliers ___ terms without notice.",
    choices: ["from changing", "to change", "changing", "from change"],
    answerIndex: 0,
    explanation_fr: "Prevent someone from + -ing.",
    word: "prevent someone from + -ing",
  },
  {
    id: "t5-22",
    prompt: "The new policy makes teams ___ monthly.",
    choices: ["report", "to report", "reporting", "reported"],
    answerIndex: 0,
    explanation_fr:
      "Après make / let + personne, on emploie la base verbale sans to.",
    word: "make / let someone + base verb",
  },
  {
    id: "t5-23",
    prompt: "The team succeeded ___ costs by 10%.",
    choices: ["in reducing", "to reduce", "in reduce", "reduces"],
    answerIndex: 0,
    explanation_fr: "Succeed in + -ing.",
    word: "succeed in + -ing",
  },
  {
    id: "t5-24",
    prompt: "We are considering ___ suppliers.",
    choices: ["changing", "to change", "change", "changed"],
    answerIndex: 0,
    explanation_fr: "Consider, avoid et postpone sont suivis d'un verbe en -ing.",
    word: "consider / avoid / postpone + -ing",
  },
  {
    id: "t5-25",
    prompt: "Neither the director nor the employees ___ available this afternoon.",
    choices: ["are", "is", "was", "has been"],
    answerIndex: 0,
    explanation_fr:
      "Avec neither… nor, le verbe s'accorde avec le sujet le plus proche : the employees (pluriel) donne are.",
    word: "neither A nor B",
  },
  {
    id: "t5-26",
    prompt: "Neither the employees nor the director ___ available this afternoon.",
    choices: ["is", "are", "were", "have been"],
    answerIndex: 0,
    explanation_fr:
      "Accord de proximité : le sujet le plus proche est the director (singulier), donc is.",
    word: "neither A nor B",
  },
  {
    id: "t5-27",
    prompt: "No sooner ___ the meeting started than the alarm went off.",
    choices: ["had", "has", "did", "was"],
    answerIndex: 0,
    explanation_fr:
      "No sooner en tête de phrase entraîne l'inversion avec had + sujet + participe passé, puis than.",
    word: "no sooner had + subject + past participle + than",
  },
  {
    id: "t5-28",
    prompt: "Hardly had we arrived ___ the presentation began.",
    choices: ["when", "as", "while", "that"],
    answerIndex: 0,
    explanation_fr:
      "Hardly / scarcely had + sujet + participe passé est suivi de when (than va avec no sooner).",
    word: "hardly had / scarcely had + subject + past participle + when",
  },
  {
    id: "t5-29",
    prompt: "___ we known about the delay, we would have acted sooner.",
    choices: ["Had", "Have", "If", "Should"],
    answerIndex: 0,
    explanation_fr:
      "Conditionnel passé inversé : Had + sujet + participe passé équivaut à If we had known.",
    word: "had + subject + past participle",
  },
  {
    id: "t5-30",
    prompt: "The board requested that the plan ___ revised before the vote.",
    choices: ["be", "is", "was", "being"],
    answerIndex: 0,
    explanation_fr:
      "Après request / recommend that, on emploie le subjonctif anglais : la base verbale (be), sans -s ni temps.",
    word: "request / recommend that + subject + base verb",
  },
  {
    id: "t5-31",
    prompt: "Only after the audit ___ the board be able to decide.",
    choices: ["will", "does", "to", "is"],
    answerIndex: 0,
    explanation_fr:
      "Only after en tête de phrase provoque l'inversion dans la principale : will the board be able…",
    word: "only after",
  },
  {
    id: "t5-32",
    prompt:
      "The project was delayed several times but was ___ completed in March.",
    choices: ["eventually", "currently", "rarely", "namely"],
    answerIndex: 0,
    explanation_fr:
      "Eventually = finalement. C'est un faux ami : il ne signifie pas « éventuellement » (possibly).",
    word: "eventually",
  },
  {
    id: "t5-33",
    prompt: "All suppliers must ___ with the new safety regulations.",
    choices: ["comply", "approve", "retain", "allocate"],
    answerIndex: 0,
    explanation_fr: "To comply with = se conformer à.",
    word: "to comply with",
  },
  {
    id: "t5-34",
    prompt: "The company will ___ employees for all travel expenses.",
    choices: ["reimburse", "allocate", "oversee", "renew"],
    answerIndex: 0,
    explanation_fr:
      "To reimburse someone for something = rembourser quelqu'un de quelque chose.",
    word: "to reimburse",
  },
  {
    id: "t5-35",
    prompt: "A ___ of skilled workers slowed production.",
    choices: ["shortage", "assumption", "threshold", "commitment"],
    answerIndex: 0,
    explanation_fr: "A shortage of = une pénurie de.",
    word: "shortage",
  },
  {
    id: "t5-36",
    prompt: "We found a ___ between the invoice and the delivery note.",
    choices: ["discrepancy", "compliance", "eligibility", "requirement"],
    answerIndex: 0,
    explanation_fr:
      "Une discrepancy est un écart ou une incohérence entre deux documents.",
    word: "discrepancy",
  },
  {
    id: "t5-37",
    prompt: "The ___ meeting will take place next Tuesday.",
    choices: ["upcoming", "duly", "compelling", "impartial"],
    answerIndex: 0,
    explanation_fr: "Upcoming = à venir. Duly est un adverbe (dûment).",
    word: "upcoming",
  },
  {
    id: "t5-38",
    prompt: "Please confirm the changes ___ so that there is a record.",
    choices: ["in writing", "so far", "in particular", "prior to"],
    answerIndex: 0,
    explanation_fr: "In writing = par écrit.",
    word: "in writing",
  },
  {
    id: "t5-39",
    prompt: "Employees are entitled ___ reimbursement for approved travel costs.",
    choices: ["to", "for", "of", "at"],
    answerIndex: 0,
    explanation_fr: "Be entitled to + nom ou base verbale = avoir droit à.",
    word: "be entitled to + noun / base verb",
  },
  {
    id: "t5-40",
    prompt: "Please ___ your expense report by close of business Friday.",
    choices: ["submit", "incur", "cease", "warrant"],
    answerIndex: 0,
    explanation_fr:
      "To submit = soumettre / transmettre un document. By close of business = avant la fin de la journée ouvrée.",
    word: "to submit",
  },
];

// Parts 6 et 7 : un passage = un texte + ses questions. Les blancs de la Part 6
// sont repérés par [1], [2]… dans le texte.
export const TOEIC_PASSAGES = [
  {
    id: "t6-01",
    part: 6,
    title: "Notice to customers",
    text: "Subject: Change to our delivery schedule\n\nDear customers,\n\nOur warehouse will be closed for inventory from May 12 to May 14. [1], all orders placed during this period will be shipped on May 15. Express orders can still be processed [2] you contact our customer service team before May 10. [3] the short delay, we are confident that the new system will improve accuracy.\n\nWe apologize for any inconvenience and look forward to [4] you soon.\n\nSincerely,\nCustomer Care Team",
    questions: [
      {
        id: "t6-01-1",
        prompt: "Choose the best word or phrase for blank [1].",
        choices: ["Accordingly", "Whereas", "Unless", "Despite"],
        answerIndex: 0,
        explanation_fr:
          "L'entrepôt est fermé, donc les commandes partiront plus tard : accordingly (en conséquence) exprime cette conséquence.",
        word: "accordingly",
      },
      {
        id: "t6-01-2",
        prompt: "Choose the best word or phrase for blank [2].",
        choices: ["provided that", "unless", "despite", "whereas"],
        answerIndex: 0,
        explanation_fr:
          "La commande express reste possible à condition que le client prévienne avant le 10 mai : provided that. Unless inverserait le sens.",
        word: "provided that",
      },
      {
        id: "t6-01-3",
        prompt: "Choose the best word or phrase for blank [3].",
        choices: ["Despite", "Although", "Nevertheless", "Unless"],
        answerIndex: 0,
        explanation_fr:
          "Le blanc est suivi d'un groupe nominal (the short delay) : despite convient. Although exigerait un sujet et un verbe.",
        word: "despite / in spite of",
      },
      {
        id: "t6-01-4",
        prompt: "Choose the best word or phrase for blank [4].",
        choices: ["serving", "serve", "to serve", "served"],
        answerIndex: 0,
        explanation_fr:
          "Look forward to est suivi d'un -ing, car to est une préposition.",
        word: "look forward to + noun / -ing",
      },
    ],
  },
  {
    id: "t6-02",
    part: 6,
    title: "Internal memo",
    text: "MEMO\nTo: All employees\nFrom: Finance Department\nSubject: New expense policy\n\nStarting June 1, all travel expenses must be submitted within 30 days, [1] of the destination. Employees are entitled [2] reimbursement of reasonable costs, [3] the expense exceeds the approved threshold. [4], managers are expected to approve claims within five working days.",
    questions: [
      {
        id: "t6-02-1",
        prompt: "Choose the best word or phrase for blank [1].",
        choices: ["regardless", "despite", "instead", "whereas"],
        answerIndex: 0,
        explanation_fr:
          "Regardless of the destination = quelle que soit la destination. Le of est déjà dans le texte.",
        word: "regardless of / irrespective of",
      },
      {
        id: "t6-02-2",
        prompt: "Choose the best word or phrase for blank [2].",
        choices: ["to", "for", "of", "at"],
        answerIndex: 0,
        explanation_fr: "Be entitled to + nom (avoir droit à).",
        word: "be entitled to + noun / base verb",
      },
      {
        id: "t6-02-3",
        prompt: "Choose the best word or phrase for blank [3].",
        choices: ["unless", "despite", "whereas", "owing to"],
        answerIndex: 0,
        explanation_fr:
          "Les frais sont remboursés sauf si le seuil est dépassé : unless + présent (exceeds).",
        word: "unless",
      },
      {
        id: "t6-02-4",
        prompt: "Choose the best word or phrase for blank [4].",
        choices: ["In addition", "Despite", "Unless", "Whereas"],
        answerIndex: 0,
        explanation_fr:
          "On ajoute une information : in addition (en outre), qui peut commencer une phrase et est suivi d'une virgule.",
        word: "in addition",
      },
    ],
  },
  {
    id: "t6-03",
    part: 6,
    title: "Announcement",
    text: "Meridian Foods is pleased to announce the launch of its new supplier portal.\n\nThe portal [1] suppliers to upload invoices directly. [2] the old email system will remain available until July, suppliers are encouraged to switch early. Payments will be processed within five days [3] all documents are complete.\n\nSuppliers who wish to attend the online training on June 3 must register [4].",
    questions: [
      {
        id: "t6-03-1",
        prompt: "Choose the best word or phrase for blank [1].",
        choices: ["allows", "allow", "to allow", "allowing"],
        answerIndex: 0,
        explanation_fr:
          "Le sujet the portal est singulier : le verbe est à la 3e personne (allows). Allow someone to + base verbale.",
        word: "allow someone to + base verb",
      },
      {
        id: "t6-03-2",
        prompt: "Choose the best word or phrase for blank [2].",
        choices: ["Although", "Despite", "However", "Unless"],
        answerIndex: 0,
        explanation_fr:
          "Le blanc introduit une proposition complète (the old email system will remain…) : although. Despite demande un nom.",
        word: "although / even though",
      },
      {
        id: "t6-03-3",
        prompt: "Choose the best word or phrase for blank [3].",
        choices: ["provided that", "despite", "owing to", "in order to"],
        answerIndex: 0,
        explanation_fr:
          "Les paiements seront traités à condition que les documents soient complets : provided that + proposition.",
        word: "provided that",
      },
      {
        id: "t6-03-4",
        prompt: "Choose the best word or phrase for blank [4].",
        choices: ["in advance", "so far", "instead", "as a result"],
        answerIndex: 0,
        explanation_fr: "Register in advance = s'inscrire à l'avance.",
        word: "in advance",
      },
    ],
  },
  {
    id: "t7-01",
    part: 7,
    title: "Email · New delivery procedure",
    text: "From: Laura Kim, Operations Manager\nTo: All department heads\nSubject: New delivery procedure\n\nStarting on March 1, all shipments from our main supplier, Norvik Ltd., will be delivered to the Rotterdam warehouse instead of the Antwerp site. The change is due to a shortage of storage space in Antwerp.\n\nDepartment heads must submit their orders at least 10 days in advance. Orders sent at short notice will be handled only subject to availability. Please note that the lead time for imported goods may increase by two days.\n\nA short briefing will take place on February 20 at 10:00. Attendance is expected from all managers.",
    questions: [
      {
        id: "t7-01-1",
        prompt: "Why will deliveries be redirected to Rotterdam?",
        choices: [
          "There is not enough storage space in Antwerp.",
          "Norvik Ltd. has closed its Antwerp site.",
          "Shipping costs to Antwerp have increased.",
          "The Rotterdam warehouse is cheaper to run.",
        ],
        answerIndex: 0,
        explanation_fr:
          "Le texte dit « due to a shortage of storage space in Antwerp » : manque de place de stockage à Anvers.",
        word: "shortage",
      },
      {
        id: "t7-01-2",
        prompt: "What are department heads asked to do?",
        choices: [
          "Submit orders at least 10 days in advance.",
          "Collect shipments in Rotterdam themselves.",
          "Contact Norvik Ltd. directly.",
          "Reduce the quantity of goods ordered.",
        ],
        answerIndex: 0,
        explanation_fr:
          "« Department heads must submit their orders at least 10 days in advance. »",
        word: "in advance",
      },
      {
        id: "t7-01-3",
        prompt: "What is indicated about the briefing?",
        choices: [
          "Managers are expected to attend it.",
          "It will take place in Rotterdam.",
          "It is optional for department heads.",
          "It will be repeated in March.",
        ],
        answerIndex: 0,
        explanation_fr:
          "« Attendance is expected from all managers » : la présence des responsables est attendue (be expected to).",
        word: "be expected to + base verb",
      },
    ],
  },
  {
    id: "t7-02",
    part: 7,
    title: "Notice · Travel reimbursement",
    text: "Notice to employees — Travel reimbursement\n\nEffective April 1, employees who travel on business are eligible for reimbursement of transport and accommodation costs, provided that receipts are submitted within 30 days. Meals are reimbursed up to $40 per day. Costs above this threshold will be approved only in writing by a department manager.\n\nClaims that do not comply with these requirements will not be processed. Questions should be sent to the HR department.",
    questions: [
      {
        id: "t7-02-1",
        prompt: "What is required to receive reimbursement?",
        choices: [
          "Receipts submitted within 30 days",
          "A signed contract with the hotel",
          "Approval from HR for every trip",
          "A written report on the trip",
        ],
        answerIndex: 0,
        explanation_fr:
          "« provided that receipts are submitted within 30 days » : les justificatifs doivent être remis sous 30 jours.",
        word: "provided that",
      },
      {
        id: "t7-02-2",
        prompt: "What happens if a day's meals cost more than $40?",
        choices: [
          "A department manager must approve the extra amount in writing.",
          "The employee is reimbursed in full.",
          "The claim is automatically rejected.",
          "The HR department pays the difference.",
        ],
        answerIndex: 0,
        explanation_fr:
          "« Costs above this threshold will be approved only in writing by a department manager. »",
        word: "threshold",
      },
      {
        id: "t7-02-3",
        prompt:
          "In the notice, the phrase “comply with” is closest in meaning to",
        choices: ["follow", "reject", "delay", "amend"],
        answerIndex: 0,
        explanation_fr:
          "To comply with = se conformer à, donc follow (suivre, respecter).",
        word: "to comply with",
      },
    ],
  },
  {
    id: "t7-03",
    part: 7,
    title: "Email · Invoice query",
    text: "To: Mr. Santos\nFrom: Helen Park, Customer Service\nSubject: Invoice no. 2231\n\nDear Mr. Santos,\n\nThank you for your message of June 4. We have reviewed invoice no. 2231 and found a discrepancy between the quantity ordered (500 units) and the quantity shipped (450 units). The remaining 50 units are currently out of stock owing to a supply chain issue and will be delivered no later than June 20.\n\nIn the meantime, we have issued a credit note for the missing items. Although we regret the inconvenience, we are committed to resolving the matter quickly. Please let us know in writing if the revised arrangement is acceptable.\n\nBest regards,\nHelen Park",
    questions: [
      {
        id: "t7-03-1",
        prompt: "What problem is described in the email?",
        choices: [
          "Fewer units were shipped than ordered.",
          "The invoice was sent to the wrong address.",
          "The customer paid twice for the same order.",
          "The goods were damaged during delivery.",
        ],
        answerIndex: 0,
        explanation_fr:
          "500 unités commandées, 450 expédiées : c'est la discrepancy relevée.",
        word: "discrepancy",
      },
      {
        id: "t7-03-2",
        prompt: "When will the remaining items be delivered?",
        choices: [
          "By June 20",
          "On June 4",
          "Within five days of the invoice",
          "As soon as the credit note is paid",
        ],
        answerIndex: 0,
        explanation_fr: "« will be delivered no later than June 20 ».",
      },
      {
        id: "t7-03-3",
        prompt: "What does Ms. Park ask Mr. Santos to do?",
        choices: [
          "Confirm in writing that the arrangement is acceptable",
          "Return the 450 units already received",
          "Pay the credit note immediately",
          "Contact the supplier directly",
        ],
        answerIndex: 0,
        explanation_fr:
          "« Please let us know in writing if the revised arrangement is acceptable. »",
        word: "in writing",
      },
    ],
  },
];
