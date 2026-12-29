import "server-only";

import { GoogleGenAI } from "@google/genai";

const MODEL =
  process.env.GOOGLE_EMBEDDING_MODEL ?? "gemini-embedding-001";

const DIMENSIONS = Number(
  process.env.GOOGLE_EMBEDDING_DIMENSIONS ?? 768
);

type EmbeddingTask =
  | "RETRIEVAL_DOCUMENT"
  | "RETRIEVAL_QUERY";

function getGoogleClient() {
  const apiKey = process.env.GOOGLE_GENERATIVE_AI_API_KEY;

  if (!apiKey) {
    throw new Error("Google API key is not configured.");
  }

  return new GoogleGenAI({ apiKey });
}

function normalizeVector(values: number[]): number[] {
  if (
    values.length !== DIMENSIONS ||
    values.some((value) => !Number.isFinite(value))
  ) {
    throw new Error("Invalid embedding vector.");
  }

  const magnitude = Math.sqrt(
    values.reduce((sum, value) => sum + value * value, 0)
  );

  if (magnitude === 0) {
    throw new Error("Embedding vector has zero magnitude.");
  }

  return values.map((value) => value / magnitude);
}

export async function generateEmbeddings(
  texts: string[],
  taskType: EmbeddingTask,
  documentTitle?: string
): Promise<number[][]> {
  if (texts.length === 0) return [];

  const client = getGoogleClient();

  const response = await client.models.embedContent({
    model: MODEL,
    contents: texts,
    config: {
      taskType,
      outputDimensionality: DIMENSIONS, 
      ...(taskType === "RETRIEVAL_DOCUMENT" && documentTitle
        ? { title: documentTitle }
        : {}),
    },
  });

  const embeddings = response.embeddings;

  if (!embeddings || embeddings.length !== texts.length) {
    throw new Error("Embedding response count mismatch.");
  }

  return embeddings.map((item) => {
    if (!item.values) {
      throw new Error("Embedding values are missing.");
    }

    return normalizeVector(item.values);
  });
}