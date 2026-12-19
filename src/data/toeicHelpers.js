// Fabriques de questions : la bonne réponse est toujours écrite en premier (answerIndex 0),
// l'ordre est mélangé à chaque passage d'examen (voir src/lib/toeicExam.js).

export function makeQuestion(id, prompt, choices, explanation_fr, word) {
  return {
    id,
    prompt,
    choices,
    answerIndex: 0,
    explanation_fr,
    ...(word ? { word } : {}),
  };
}

// Part 2 : question ou phrase entendue, 3 réponses entendues.
export function makeResponseItem(id, prompt, responses, explanation_fr, word) {
  return {
    id,
    prompt,
    choices: responses,
    answerIndex: 0,
    explanation_fr,
    ...(word ? { word } : {}),
  };
}

export function makePassage(id, part, title, text, questions) {
  return { id, part, title, text, questions };
}

// Parts 3 et 4 : script lu par la synthèse vocale (M = voix grave, W = voix aiguë).
export function makeScript(id, part, title, lines, questions) {
  return {
    id,
    part,
    title,
    lines: lines.map(([speaker, text]) => ({ speaker, text })),
    questions,
  };
}
