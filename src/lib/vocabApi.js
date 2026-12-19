import { supabase } from "./supabaseClient";
import { getLocalDateKey } from "./streak";

const PAGE_SIZE = 1000;

function trimRequired(value) {
  return typeof value === "string" ? value.trim() : "";
}

function trimOptional(value) {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

export async function fetchAllWords() {
  const allWords = [];
  let from = 0;

  while (true) {
    const to = from + PAGE_SIZE - 1;
    const { data, error } = await supabase
      .from("vocabulary")
      .select("*")
      .order("created_at", { ascending: false })
      .order("id", { ascending: false })
      .range(from, to);

    if (error) {
      throw error;
    }

    const batch = Array.isArray(data) ? data : [];
    allWords.push(...batch);

    if (batch.length < PAGE_SIZE) {
      break;
    }
    from += PAGE_SIZE;
  }

  return allWords;
}

export async function fetchWordsEnglishSet() {
  const englishSet = new Set();
  let from = 0;

  while (true) {
    const to = from + PAGE_SIZE - 1;
    const { data, error } = await supabase
      .from("vocabulary")
      .select("english")
      .order("created_at", { ascending: false })
      .order("id", { ascending: false })
      .range(from, to);

    if (error) {
      throw error;
    }

    const batch = Array.isArray(data) ? data : [];
    for (const row of batch) {
      if (typeof row?.english === "string") {
        const normalized = row.english.trim().toLowerCase();
        if (normalized) {
          englishSet.add(normalized);
        }
      }
    }

    if (batch.length < PAGE_SIZE) {
      break;
    }
    from += PAGE_SIZE;
  }

  return englishSet;
}

export async function addWord({
  english,
  french,
  category,
  understanding,
  example_en,
  example_fr,
  notes,
}) {
  const payload = {
    english: trimRequired(english),
    french: trimRequired(french),
    category: trimRequired(category) || "Other",
    understanding: trimRequired(understanding) || "bad",
    example_en: trimOptional(example_en),
    example_fr: trimOptional(example_fr),
    notes: trimOptional(notes),
    next_review_at: new Date().toISOString(),
  };

  const { data, error } = await supabase
    .from("vocabulary")
    .insert([payload])
    .select()
    .single();

  if (error) {
    throw error;
  }

  return data;
}

const INSERT_CHUNK_SIZE = 100;

// Insère plusieurs mots d'un coup dans le lexique de l'utilisateur connecté (RLS : user_id = auth.uid()).
export async function addWords(entries) {
  const nowIso = new Date().toISOString();
  const payloads = (Array.isArray(entries) ? entries : [])
    .map((entry) => ({
      english: trimRequired(entry.english),
      french: trimRequired(entry.french),
      category: trimRequired(entry.category) || "Other",
      understanding: "bad",
      example_en: trimOptional(entry.example_en),
      example_fr: trimOptional(entry.example_fr),
      notes: trimOptional(entry.notes),
      next_review_at: nowIso,
    }))
    .filter((payload) => payload.english && payload.french);

  const saved = [];
  try {
    for (let i = 0; i < payloads.length; i += INSERT_CHUNK_SIZE) {
      const { data, error } = await supabase
        .from("vocabulary")
        .insert(payloads.slice(i, i + INSERT_CHUNK_SIZE))
        .select();

      if (error) {
        throw error;
      }
      saved.push(...(Array.isArray(data) ? data : []));
    }
  } catch (error) {
    // Les lots déjà enregistrés restent en base : on les expose pour que l'appelant
    // mette sa liste à jour et ne réinsère pas deux fois les mêmes mots.
    error.partial = saved;
    throw error;
  }

  return saved;
}

export async function updateWord(id, patch) {
  const sanitized = { ...(patch || {}) };

  if ("english" in sanitized && typeof sanitized.english === "string") {
    sanitized.english = sanitized.english.trim();
  }
  if ("french" in sanitized && typeof sanitized.french === "string") {
    sanitized.french = sanitized.french.trim();
  }
  if ("category" in sanitized && typeof sanitized.category === "string") {
    sanitized.category = sanitized.category.trim() || "Other";
  }
  if ("example_en" in sanitized) {
    sanitized.example_en = trimOptional(sanitized.example_en);
  }
  if ("example_fr" in sanitized) {
    sanitized.example_fr = trimOptional(sanitized.example_fr);
  }
  if ("notes" in sanitized) {
    sanitized.notes = trimOptional(sanitized.notes);
  }

  const { data, error } = await supabase
    .from("vocabulary")
    .update(sanitized)
    .eq("id", id)
    .select()
    .single();

  if (error) {
    throw error;
  }

  return data;
}

export async function deleteWord(id) {
  const { error } = await supabase.from("vocabulary").delete().eq("id", id);

  if (error) {
    throw error;
  }
}

export async function fetchDailyActivity(days = 30) {
  const safeDays =
    Number.isFinite(Number(days)) && Number(days) > 0
      ? Math.floor(Number(days))
      : 30;
  const start = new Date();
  start.setDate(start.getDate() - safeDays);
  const sinceDateKey = getLocalDateKey(start);

  const { data, error } = await supabase
    .from("vocab_daily_activity")
    .select("*")
    .gte("activity_date", sinceDateKey)
    .order("activity_date", { ascending: false });

  if (error) {
    throw error;
  }

  return Array.isArray(data) ? data : [];
}

export async function recordActivity({
  reviews = 0,
  practice = 0,
  date = new Date(),
} = {}) {
  try {
    const safeReviews = Math.max(0, Math.floor(Number(reviews) || 0));
    const safePractice = Math.max(0, Math.floor(Number(practice) || 0));

    const { error } = await supabase.rpc("vocab_record_activity", {
      p_date: getLocalDateKey(date),
      p_reviews: safeReviews,
      p_practice: safePractice,
    });

    return { error: error ?? null };
  } catch (error) {
    return { error };
  }
}

export async function fetchItemProgress(module) {
  let query = supabase
    .from("vocab_item_progress")
    .select("*")
    .order("last_practiced_at", { ascending: false });

  if (module) {
    query = query.eq("module", module);
  }

  const { data, error } = await query;

  if (error) {
    throw error;
  }

  return Array.isArray(data) ? data : [];
}

export async function upsertItemProgress({
  module,
  item_id,
  status = "learning",
  attempts = 0,
  correct_count = 0,
}) {
  const { data: sessionData } = await supabase.auth.getSession();
  const userId = sessionData?.session?.user?.id;

  const row = {
    ...(userId ? { user_id: userId } : {}),
    module,
    item_id,
    status,
    attempts: Math.max(0, Math.floor(Number(attempts) || 0)),
    correct_count: Math.max(0, Math.floor(Number(correct_count) || 0)),
    last_practiced_at: new Date().toISOString(),
  };

  const { data, error } = await supabase
    .from("vocab_item_progress")
    .upsert(row, { onConflict: "user_id,module,item_id" })
    .select()
    .single();

  if (error) {
    throw error;
  }

  return data;
}
