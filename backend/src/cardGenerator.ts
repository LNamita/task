/**
 * Card generation.
 *
 * Two strategies are supported:
 *   1. Gemini  - used when GEMINI_API_KEY is set.
 *   2. Mock    - deterministic, dependency-free fallback so the app runs
 *                out-of-the-box without any API key.
 *
 * The rest of the app only depends on `generateCard()`, so swapping providers
 * (e.g. OpenAI) would only touch this file.
 */

import type { LearningCard } from "./types.js";

const GEMINI_API_KEY = process.env.GEMINI_API_KEY?.trim();
const GEMINI_MODEL = process.env.GEMINI_MODEL?.trim() || "gemini-2.0-flash";

/** Each card focuses on a different angle so the 3-card deck feels cohesive. */
const CARD_ANGLES = [
  "a beginner-friendly introduction and definition",
  "how it works or its key principles",
  "why it matters and its real-world impact",
];

export function isUsingGemini(): boolean {
  return Boolean(GEMINI_API_KEY);
}

/**
 * Generate a single learning card for `topic` at position `index`.
 * Throws on failure (e.g. Gemini error) so the caller can emit an error event.
 */
export async function generateCard(
  topic: string,
  index: number,
  total: number,
): Promise<LearningCard> {
  const angle = CARD_ANGLES[index] ?? "an interesting aspect";

  if (GEMINI_API_KEY) {
    return generateWithGemini(topic, index, total, angle);
  }
  return generateMock(topic, index, angle);
}

/* ------------------------------------------------------------------ */
/* Gemini                                                              */
/* ------------------------------------------------------------------ */

async function generateWithGemini(
  topic: string,
  index: number,
  total: number,
  angle: string,
): Promise<LearningCard> {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${GEMINI_API_KEY}`;

  const prompt = `You are creating learning flashcards about "${topic}".
Generate card ${index + 1} of ${total}, focusing on ${angle}.
Keep it accurate, concise and engaging for a curious learner.`;

  const body = {
    contents: [{ parts: [{ text: prompt }] }],
    generationConfig: {
      temperature: 0.7,
      responseMimeType: "application/json",
      responseSchema: {
        type: "object",
        properties: {
          title: { type: "string" },
          keyConcept: { type: "string", description: "2-3 sentences" },
          funFact: { type: "string" },
        },
        required: ["title", "keyConcept", "funFact"],
      },
    },
  };

  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    throw new Error(`Gemini request failed (${res.status}): ${detail.slice(0, 200)}`);
  }

  const data = (await res.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };

  const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) {
    throw new Error("Gemini returned an empty response.");
  }

  let parsed: { title?: string; keyConcept?: string; funFact?: string };
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error("Gemini returned malformed JSON.");
  }

  return {
    index,
    title: parsed.title?.trim() || `${topic} — Card ${index + 1}`,
    keyConcept: parsed.keyConcept?.trim() || "No concept returned.",
    funFact: parsed.funFact?.trim() || "No fun fact returned.",
  };
}

/* ------------------------------------------------------------------ */
/* Mock fallback                                                       */
/* ------------------------------------------------------------------ */

function generateMock(topic: string, index: number, angle: string): LearningCard {
  const titles = [
    `Introducing ${topic}`,
    `How ${topic} Works`,
    `Why ${topic} Matters`,
  ];

  const concepts = [
    `${topic} is a foundational idea worth understanding. At its core, it describes a concept that learners encounter early on. This card offers ${angle}.`,
    `Understanding the mechanics of ${topic} reveals how its parts fit together. The underlying principles follow consistent, observable patterns. Grasping them makes the topic far easier to apply.`,
    `${topic} shows up in everyday life and many fields of study. Its impact reaches further than most people first expect. Knowing why it matters helps connect theory to the real world.`,
  ];

  const funFacts = [
    `Curiosity tip: people often discover ${topic} through a question they didn't expect to ask!`,
    `Did you know? Experts still debate some of the finer details of ${topic} today.`,
    `Fun fact: ${topic} connects to subjects you might never have guessed were related.`,
  ];

  return {
    index,
    title: titles[index] ?? `${topic} — Card ${index + 1}`,
    keyConcept: concepts[index] ?? concepts[0],
    funFact: funFacts[index] ?? funFacts[0],
  };
}
