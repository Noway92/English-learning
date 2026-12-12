export const GRAMMAR_TOPICS = [
  {
    id: "present_perfect",
    label: "Present Perfect vs Past Simple",
    description: "Choisir entre lien avec le présent et événement passé daté.",
  },
  {
    id: "for_since_ago",
    label: "For, Since & Ago",
    description: "Exprimer une durée, un point de départ ou un recul dans le passé.",
  },
  {
    id: "prepositions",
    label: "Prépositions piégeuses",
    description: "Éviter les calques du français (depend on, consist of, discuss…).",
  },
  {
    id: "false_friends",
    label: "Faux amis",
    description: "Maîtriser actually, eventually, sensible, attend, resume, library…",
  },
  {
    id: "conditionals",
    label: "Conditionnels & Wish",
    description: "Hypothèses irréelles, regrets (wish + past) et conjonctions (unless).",
  },
  {
    id: "modals_nuances",
    label: "Modaux & nuances",
    description: "Mustn't vs don't have to, used to vs be used to, regrets et déductions.",
  },
];

export const GRAMMAR_DRILLS = [
  // =========================================================================
  // 1. PRESENT PERFECT VS PAST SIMPLE (8: 3 B1, 3 B2, 2 C1)
  // =========================================================================
  {
    id: "gr-pp-01",
    topic: "present_perfect",
    level: "B1",
    prompt: "I ___ my keys yesterday evening and had to call a locksmith.",
    choices: ["lost", "have lost", "had lost", "was losing"],
    answerIndex: 0,
    explanation_fr:
      "Avec un marqueur passé précis et terminé (yesterday evening), on utilise toujours le Past Simple.",
  },
  {
    id: "gr-pp-02",
    topic: "present_perfect",
    level: "B1",
    prompt: "___ you ever ___ to Japan?",
    choices: ["Did / go", "Have / been", "Are / going", "Were / been"],
    answerIndex: 1,
    explanation_fr:
      "Pour parler d'une expérience de vie sans date précise (avec ever), on emploie le Present Perfect (Have you ever been).",
  },
  {
    id: "gr-pp-03",
    topic: "present_perfect",
    level: "B1",
    prompt: "She ___ in Dublin since 2021 and still loves it there.",
    choices: ["lived", "lives", "has lived", "is living"],
    answerIndex: 2,
    explanation_fr:
      "Une situation commencée dans le passé qui dure encore aujourd'hui exige le Present Perfect (et non le présent simple comme en français).",
  },
  {
    id: "gr-pp-04",
    topic: "present_perfect",
    level: "B2",
    prompt: "I can't get into my account — I think I ___ my password.",
    choices: ["forgot", "have forgotten", "am forgetting", "had forgotten"],
    answerIndex: 1,
    explanation_fr:
      "Le Present Perfect relie l'action passée à sa conséquence présente (je ne peux pas me connecter maintenant).",
  },
  {
    id: "gr-pp-05",
    topic: "present_perfect",
    level: "B2",
    prompt: "When ___ the company ___ its Berlin office?",
    choices: ["has / opened", "did / open", "was / opening", "had / opened"],
    answerIndex: 1,
    explanation_fr:
      "Une question introduite par When renvoie à un moment précis du passé : Past Simple obligatoire.",
  },
  {
    id: "gr-pp-06",
    topic: "present_perfect",
    level: "B2",
    prompt: "We ___ three releases so far this quarter, and another one is planned.",
    choices: ["shipped", "were shipping", "have shipped", "had shipped"],
    answerIndex: 2,
    explanation_fr:
      "Avec so far et une période non terminée (this quarter), le bilan s'exprime au Present Perfect.",
  },
  {
    id: "gr-pp-07",
    topic: "present_perfect",
    level: "C1",
    prompt: "This is the third time the server ___ this week.",
    choices: ["crashed", "crashes", "has crashed", "is crashing"],
    answerIndex: 2,
    explanation_fr:
      "Après la structure « This is the first / second / third time… », l'anglais utilise le Present Perfect.",
  },
  {
    id: "gr-pp-08",
    topic: "present_perfect",
    level: "C1",
    prompt: "Her English has improved dramatically since she ___ working with the London team.",
    choices: ["started", "has started", "starts", "had started"],
    answerIndex: 0,
    explanation_fr:
      "Dans une subordonnée introduite par since (point de départ précis), le verbe se met au Past Simple, tandis que la principale est au Present Perfect.",
  },

  // =========================================================================
  // 2. FOR, SINCE & AGO (8: 3 B1, 3 B2, 2 C1)
  // =========================================================================
  {
    id: "gr-fsa-01",
    topic: "for_since_ago",
    level: "B1",
    prompt: "They have known each other ___ ten years.",
    choices: ["since", "for", "ago", "during"],
    answerIndex: 1,
    explanation_fr:
      "For introduit une durée (ten years), alors que since introduit un point de départ.",
  },
  {
    id: "gr-fsa-02",
    topic: "for_since_ago",
    level: "B1",
    prompt: "He moved to Montreal three years ___.",
    choices: ["since", "for", "ago", "before"],
    answerIndex: 2,
    explanation_fr:
      "Ago se place toujours après la durée et s'utilise avec le Past Simple (il y a trois ans).",
  },
  {
    id: "gr-fsa-03",
    topic: "for_since_ago",
    level: "B1",
    prompt: "I haven't heard from Lucas ___ last Tuesday.",
    choices: ["for", "ago", "since", "from"],
    answerIndex: 2,
    explanation_fr:
      "Last Tuesday est un point précis dans le temps : on emploie since avec le Present Perfect.",
  },
  {
    id: "gr-fsa-04",
    topic: "for_since_ago",
    level: "B2",
    prompt: "We waited at the gate ___ over two hours before boarding.",
    choices: ["since", "during", "for", "ago"],
    answerIndex: 2,
    explanation_fr:
      "Devant une durée chiffrée (over two hours), on utilise for — même au Past Simple — et jamais during.",
  },
  {
    id: "gr-fsa-05",
    topic: "for_since_ago",
    level: "B2",
    prompt: "I've been learning Spanish ___ ages, yet I still mix up the past tenses.",
    choices: ["since", "for", "ago", "during"],
    answerIndex: 1,
    explanation_fr:
      "Ages désigne une longue durée imprécise (depuis une éternité) : on dit toujours for ages.",
  },
  {
    id: "gr-fsa-06",
    topic: "for_since_ago",
    level: "B2",
    prompt: "She hasn't taken a single day off ___ the project launched in March.",
    choices: ["for", "ago", "since", "during"],
    answerIndex: 2,
    explanation_fr:
      "Since peut introduire toute une proposition passée servant de point de départ (depuis que le projet a été lancé).",
  },
  {
    id: "gr-fsa-07",
    topic: "for_since_ago",
    level: "C1",
    prompt: "It's been almost a decade ___ we last met in Lisbon.",
    choices: ["ago", "for", "since", "before"],
    answerIndex: 2,
    explanation_fr:
      "La tournure « It's been + durée + since + Past Simple » traduit « Cela fait X temps que… ».",
  },
  {
    id: "gr-fsa-08",
    topic: "for_since_ago",
    level: "C1",
    prompt: "The bug occurred ___ the database migration, not after it.",
    choices: ["for", "since", "during", "ago"],
    answerIndex: 2,
    explanation_fr:
      "During précède un nom d'événement (the migration, the meeting), tandis que for précède une durée mesurée.",
  },

  // =========================================================================
  // 3. PRÉPOSITIONS PIÉGEUSES (8: 3 B1, 3 B2, 2 C1)
  // =========================================================================
  {
    id: "gr-prep-01",
    topic: "prepositions",
    level: "B1",
    prompt: "Our final decision will depend ___ the test results.",
    choices: ["of", "from", "on", "to"],
    answerIndex: 2,
    explanation_fr:
      "Piège classique : en anglais on dit depend on (et jamais depend of, calque de « dépendre de »).",
  },
  {
    id: "gr-prep-02",
    topic: "prepositions",
    level: "B1",
    prompt: "Let's discuss ___ the new roadmap at tomorrow's stand-up.",
    choices: ["about", "of", "on", "(aucune préposition)"],
    answerIndex: 3,
    explanation_fr:
      "Discuss est transitif direct : on dit discuss something, jamais discuss about something.",
  },
  {
    id: "gr-prep-03",
    topic: "prepositions",
    level: "B1",
    prompt: "We arrived ___ London just before midnight.",
    choices: ["to", "in", "into", "on"],
    answerIndex: 1,
    explanation_fr:
      "Arrive s'utilise avec in pour une ville ou un pays (arrive in London) et at pour un lieu précis (arrive at the station), jamais to.",
  },
  {
    id: "gr-prep-04",
    topic: "prepositions",
    level: "B2",
    prompt: "The course consists ___ six short modules and a final project.",
    choices: ["in", "of", "with", "from"],
    answerIndex: 1,
    explanation_fr:
      "Au sens de « être composé de », on emploie consist of (et non consist in).",
  },
  {
    id: "gr-prep-05",
    topic: "prepositions",
    level: "B2",
    prompt: "She is responsible ___ coordinating the design reviews.",
    choices: ["of", "to", "for", "with"],
    answerIndex: 2,
    explanation_fr:
      "On dit responsible for + nom ou verbe en -ing (calque à éviter : responsible of).",
  },
  {
    id: "gr-prep-06",
    topic: "prepositions",
    level: "B2",
    prompt: "Thank you for reminding me ___ the deadline.",
    choices: ["of", "to", "for", "at"],
    answerIndex: 0,
    explanation_fr:
      "Remind someone of/about something (rappeler quelque chose à quelqu'un) ; remind + to s'utilise uniquement devant un verbe.",
  },
  {
    id: "gr-prep-07",
    topic: "prepositions",
    level: "C1",
    prompt: "The committee insisted ___ reviewing every single clause.",
    choices: ["to", "on", "for", "about"],
    answerIndex: 1,
    explanation_fr:
      "Insist on + verbe en -ing (insister pour faire quelque chose) ; jamais insist to.",
  },
  {
    id: "gr-prep-08",
    topic: "prepositions",
    level: "C1",
    prompt: "He finally succeeded ___ convincing the board to fund the prototype.",
    choices: ["to", "at", "in", "on"],
    answerIndex: 2,
    explanation_fr:
      "On construit toujours succeed in + verbe en -ing (contrairement à manage to + infinitif).",
  },

  // =========================================================================
  // 4. FAUX AMIS (8: 3 B1, 3 B2, 2 C1)
  // =========================================================================
  {
    id: "gr-ff-01",
    topic: "false_friends",
    level: "B1",
    prompt: "I thought the talk was at 3 p.m., but it's ___ at 2:30.",
    choices: ["currently", "actually", "eventually", "presently"],
    answerIndex: 1,
    explanation_fr:
      "Actually signifie « en fait / en réalité ». Pour dire « actuellement », on utilise currently.",
  },
  {
    id: "gr-ff-02",
    topic: "false_friends",
    level: "B1",
    prompt: "She went to the ___ to borrow two history books for free.",
    choices: ["bookshop", "library", "bookstore", "stationery"],
    answerIndex: 1,
    explanation_fr:
      "Library désigne une bibliothèque (emprunt). Une librairie (achat) se dit bookshop ou bookstore.",
  },
  {
    id: "gr-ff-03",
    topic: "false_friends",
    level: "B1",
    prompt: "Over two hundred engineers will ___ the summit in Amsterdam.",
    choices: ["assist", "attend", "wait", "support"],
    answerIndex: 1,
    explanation_fr:
      "Attend signifie « assister à / participer à » (sans préposition). Assist veut dire « aider ».",
  },
  {
    id: "gr-ff-04",
    topic: "false_friends",
    level: "B2",
    prompt: "After several delays, the train ___ pulled into the station.",
    choices: ["eventually", "possibly", "actually", "occasionally"],
    answerIndex: 0,
    explanation_fr:
      "Eventually veut dire « finalement / au bout du compte », et non « éventuellement » (possibly / maybe).",
  },
  {
    id: "gr-ff-05",
    topic: "false_friends",
    level: "B2",
    prompt: "Backing up your files before an update is a very ___ precaution.",
    choices: ["sensitive", "sensible", "sympathetic", "sentimental"],
    answerIndex: 1,
    explanation_fr:
      "Sensible signifie « raisonnable / sensé ». Pour dire « sensible », on utilise sensitive.",
  },
  {
    id: "gr-ff-06",
    topic: "false_friends",
    level: "B2",
    prompt: "The meeting will ___ after a fifteen-minute coffee break.",
    choices: ["summarize", "resume", "assume", "consume"],
    answerIndex: 1,
    explanation_fr:
      "Le verbe resume signifie « reprendre » (après une pause). « Résumer » se traduit par summarize.",
  },
  {
    id: "gr-ff-07",
    topic: "false_friends",
    level: "C1",
    prompt: "She was very ___ when she heard I had missed my flight connection.",
    choices: ["sympathetic", "sensible", "comprehensive", "convenient"],
    answerIndex: 0,
    explanation_fr:
      "Sympathetic signifie « compatissant / compréhensif », et non « sympathique » (friendly / nice).",
  },
  {
    id: "gr-ff-08",
    topic: "false_friends",
    level: "C1",
    prompt: "They published a ___ guide covering every aspect of accessibility.",
    choices: ["sympathetic", "comprehensive", "understandable", "pretentious"],
    answerIndex: 1,
    explanation_fr:
      "Comprehensive signifie « complet / exhaustif », à ne pas confondre avec « compréhensif » (understanding).",
  },

  // =========================================================================
  // 5. CONDITIONNELS & WISH (8: 3 B1, 3 B2, 2 C1)
  // =========================================================================
  {
    id: "gr-cond-01",
    topic: "conditionals",
    level: "B1",
    prompt: "If it ___ tomorrow, we'll hold the picnic indoors.",
    choices: ["will rain", "rains", "rained", "would rain"],
    answerIndex: 1,
    explanation_fr:
      "Dans le 1er conditionnel, la proposition en if est toujours au présent simple, jamais avec will.",
  },
  {
    id: "gr-cond-02",
    topic: "conditionals",
    level: "B1",
    prompt: "If I ___ more free time, I would learn to play the cello.",
    choices: ["have", "would have", "had", "will have"],
    answerIndex: 2,
    explanation_fr:
      "Le 2e conditionnel (hypothèse présente/future irréelle) se construit avec If + Past Simple, … would + base verbale.",
  },
  {
    id: "gr-cond-03",
    topic: "conditionals",
    level: "B1",
    prompt: "You won't pass the audit ___ you fix those security flaws.",
    choices: ["unless", "if not", "without", "despite"],
    answerIndex: 0,
    explanation_fr:
      "Unless signifie « à moins que / si… ne pas » et s'utilise toujours avec un verbe affirmatif.",
  },
  {
    id: "gr-cond-04",
    topic: "conditionals",
    level: "B2",
    prompt: "I wish I ___ closer to the office — my commute is exhausting.",
    choices: ["live", "lived", "would live", "will live"],
    answerIndex: 1,
    explanation_fr:
      "Pour exprimer un regret sur une situation présente, on utilise wish + Past Simple (lived).",
  },
  {
    id: "gr-cond-05",
    topic: "conditionals",
    level: "B2",
    prompt: "If we ___ earlier, we wouldn't have missed the opening keynote.",
    choices: ["left", "would leave", "had left", "have left"],
    answerIndex: 2,
    explanation_fr:
      "Le 3e conditionnel (regret sur le passé) combine If + Past Perfect (had left) et would have + participe passé.",
  },
  {
    id: "gr-cond-06",
    topic: "conditionals",
    level: "B2",
    prompt: "I wish I ___ that hasty email last night.",
    choices: ["didn't send", "wouldn't send", "hadn't sent", "haven't sent"],
    answerIndex: 2,
    explanation_fr:
      "Pour un regret portant sur une action passée, on emploie wish + Past Perfect (hadn't sent).",
  },
  {
    id: "gr-cond-07",
    topic: "conditionals",
    level: "C1",
    prompt: "If she had accepted that scholarship, she ___ in Zurich today.",
    choices: ["would live", "would have lived", "lived", "will live"],
    answerIndex: 0,
    explanation_fr:
      "Conditionnel mixte : cause passée (had accepted) + conséquence présente (today) → would + base verbale.",
  },
  {
    id: "gr-cond-08",
    topic: "conditionals",
    level: "C1",
    prompt: "___ I known about the traffic jam, I would have taken the metro.",
    choices: ["If", "Would", "Had", "Should"],
    answerIndex: 2,
    explanation_fr:
      "À l'écrit soutenu, on peut omettre if dans le 3e conditionnel en inversant Had + sujet (Had I known = If I had known).",
  },

  // =========================================================================
  // 6. MODAUX & NUANCES (8: 3 B1, 3 B2, 2 C1)
  // =========================================================================
  {
    id: "gr-mod-01",
    topic: "modals_nuances",
    level: "B1",
    prompt: "Admission is free today, so you ___ buy a ticket.",
    choices: ["mustn't", "don't have to", "can't", "shouldn't"],
    answerIndex: 1,
    explanation_fr:
      "Don't have to exprime l'absence d'obligation (« tu n'es pas obligé »), alors que mustn't exprime une interdiction.",
  },
  {
    id: "gr-mod-02",
    topic: "modals_nuances",
    level: "B1",
    prompt: "You ___ share your login credentials with anyone — it's strictly forbidden.",
    choices: ["don't have to", "needn't", "mustn't", "might not"],
    answerIndex: 2,
    explanation_fr:
      "Mustn't exprime une interdiction ferme (« il ne faut surtout pas »).",
  },
  {
    id: "gr-mod-03",
    topic: "modals_nuances",
    level: "B1",
    prompt: "I ___ live in Marseille when I was a student, before moving north.",
    choices: ["am used to", "used to", "use to", "was used to"],
    answerIndex: 1,
    explanation_fr:
      "Used to + base verbale décrit une habitude ou situation passée aujourd'hui révolue.",
  },
  {
    id: "gr-mod-04",
    topic: "modals_nuances",
    level: "B2",
    prompt: "Working remotely felt odd at first, but now I'm used to ___ from home.",
    choices: ["work", "working", "worked", "be working"],
    answerIndex: 1,
    explanation_fr:
      "Be used to (« être habitué à ») est suivi d'un nom ou d'un verbe en -ing, jamais de l'infinitif nu.",
  },
  {
    id: "gr-mod-05",
    topic: "modals_nuances",
    level: "B2",
    prompt: "We ___ checked the backup before wiping the old drive — now it's gone.",
    choices: ["should have", "must have", "would have", "can have"],
    answerIndex: 0,
    explanation_fr:
      "Should have + participe passé exprime un reproche ou un regret (« nous aurions dû vérifier »).",
  },
  {
    id: "gr-mod-06",
    topic: "modals_nuances",
    level: "B2",
    prompt: "The lights are off and her car is gone — she ___ left already.",
    choices: ["should have", "must have", "can have", "had to"],
    answerIndex: 1,
    explanation_fr:
      "Must have + participe passé exprime une quasi-certitude logique sur le passé (« elle a dû partir »).",
  },
  {
    id: "gr-mod-07",
    topic: "modals_nuances",
    level: "C1",
    prompt: "You ___ brought a jacket; it's 28°C outside, though thanks for thinking of it.",
    choices: ["mustn't have", "needn't have", "couldn't have", "didn't have to"],
    answerIndex: 1,
    explanation_fr:
      "Needn't have + participe passé indique qu'une action a été faite alors qu'elle n'était pas nécessaire.",
  },
  {
    id: "gr-mod-08",
    topic: "modals_nuances",
    level: "C1",
    prompt: "He ___ seen your message yet — he's been on a transatlantic flight.",
    choices: ["mustn't have", "can't have", "shouldn't have", "wouldn't have"],
    answerIndex: 1,
    explanation_fr:
      "Pour exprimer l'impossibilité logique dans le passé (« il n'a pas pu voir »), on utilise can't have (jamais mustn't have).",
  },
];
