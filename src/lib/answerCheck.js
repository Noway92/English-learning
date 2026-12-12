export function normalizeAnswer(str) {
  if (typeof str !== "string") {
    return "";
  }

  return str
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/['’`]/g, "")
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function levenshtein(a, b) {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;

  let prev = a;
  let curr = b;
  if (prev.length > curr.length) {
    prev = b;
    curr = a;
  }

  const row = new Array(prev.length + 1);
  for (let i = 0; i <= prev.length; i += 1) {
    row[i] = i;
  }

  for (let j = 1; j <= curr.length; j += 1) {
    let previousDiagonal = row[0];
    row[0] = j;
    for (let i = 1; i <= prev.length; i += 1) {
      const temp = row[i];
      const cost = prev[i - 1] === curr[j - 1] ? 0 : 1;
      row[i] = Math.min(
        row[i] + 1,
        row[i - 1] + 1,
        previousDiagonal + cost
      );
      previousDiagonal = temp;
    }
  }

  return row[prev.length];
}

function extractVariants(expectedAnswer) {
  if (typeof expectedAnswer !== "string") {
    return [];
  }

  const trimmedFull = expectedAnswer.trim();
  if (!trimmedFull) {
    return [];
  }

  const rawList = [trimmedFull];
  if (/[/,]/.test(trimmedFull)) {
    for (const part of trimmedFull.split(/[/,]/)) {
      const cleaned = part.trim();
      if (cleaned) {
        rawList.push(cleaned);
      }
    }
  }

  const seen = new Set();
  const variants = [];
  for (const raw of rawList) {
    const norm = normalizeAnswer(raw);
    if (norm && !seen.has(norm)) {
      seen.add(norm);
      variants.push({ raw, norm });
    }
  }
  return variants;
}

function getAllowedDistance(length) {
  if (length >= 9) return 2;
  if (length >= 5) return 1;
  return 0;
}

export function checkAnswer(userAnswer, expectedAnswer) {
  const normalizedUser = normalizeAnswer(userAnswer);
  if (!normalizedUser) {
    return { status: "wrong", matchedVariant: null };
  }

  const variants = extractVariants(expectedAnswer);
  if (!variants.length) {
    return { status: "wrong", matchedVariant: null };
  }

  for (const variant of variants) {
    if (normalizedUser === variant.norm) {
      return { status: "exact", matchedVariant: variant.raw };
    }
  }

  let bestMatch = null;
  let bestDistance = Infinity;

  for (const variant of variants) {
    const maxDist = getAllowedDistance(variant.norm.length);
    if (maxDist === 0) {
      continue;
    }
    const dist = levenshtein(normalizedUser, variant.norm);
    if (dist <= maxDist && dist < bestDistance) {
      bestDistance = dist;
      bestMatch = variant.raw;
    }
  }

  if (bestMatch !== null) {
    return { status: "close", matchedVariant: bestMatch };
  }

  return { status: "wrong", matchedVariant: null };
}
