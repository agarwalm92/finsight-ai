
import "server-only";

import { searchSimilarChunks } from "./vector-search";
import { searchKeywordChunks } from "./keyword-search";
import type { RetrievedChunk } from "./vector-search";

export type HybridRetrievedChunk = RetrievedChunk & {
  vectorRank?: number;
  keywordRank?: number;
  rrfScore: number;
};

const RRF_CONSTANT = 60;

export async function searchHybridChunks(
  question: string,
  documentId?: string,
  limit = 5
): Promise<HybridRetrievedChunk[]> {

  // Step 1: Run both searches in parallel
  const candidateLimit = Math.min(limit * 2, 20);

  const [vectorResults, keywordResults] = await Promise.all([
    searchSimilarChunks(question, documentId, candidateLimit),
    searchKeywordChunks(question, documentId, candidateLimit),
  ]);

  // Step 2: Create a map to combine duplicate chunks
  const combined = new Map<string, HybridRetrievedChunk>();

  // Step 3: Add semantic search results
  vectorResults.forEach((chunk, index) => {
    combined.set(chunk.id, {
      ...chunk,
      vectorRank: index + 1,
      rrfScore: 1 / (RRF_CONSTANT + index + 1),
    });
  });

  // Step 4: Add keyword search results
  keywordResults.forEach((chunk, index) => {
    const existing = combined.get(chunk.id);

    if (existing) {
      existing.keywordRank = index + 1;
      existing.rrfScore +=
        1 / (RRF_CONSTANT + index + 1);
    } else {
      const { rank: _rank, ...chunkData } = chunk;

      combined.set(chunk.id, {
        ...chunkData,
        keywordRank: index + 1,
        rrfScore: 1 / (RRF_CONSTANT + index + 1),
      });
    }
  });

  // Step 5: Sort by combined relevance and return top results
  return Array.from(combined.values())
    .sort((a, b) => b.rrfScore - a.rrfScore)
    .slice(0, limit);
}
