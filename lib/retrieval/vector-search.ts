
import "server-only";

import { supabase } from "@/lib/supabase/server";
import { generateEmbeddings } from "@/lib/ingestion/embeddings";

export type RetrievedChunk = {
  id: string;
  document_id: string;
  content: string;
  page_number: number;
  chunk_index: number;
  similarity: number;
};

export async function searchSimilarChunks(
  question: string,
  documentId?: string,
  limit = 5
): Promise<RetrievedChunk[]> {

  // Step 1: Convert the question into an embedding
  const [queryEmbedding] = await generateEmbeddings(
    [question],
    "RETRIEVAL_QUERY"
  );

  if (!queryEmbedding) {
    throw new Error("Failed to generate question embedding.");
  }

  // Step 2: Search Supabase using our PostgreSQL function
  const { data, error } = await supabase.rpc(
    "match_document_chunks",
    {
      query_embedding: queryEmbedding,
      match_count: limit,
      filter_document_id: documentId ?? null,
    }
  );

  // Step 3: Handle database errors
  if (error) {
    console.error("Vector search failed:", error.message);
    throw new Error("Unable to retrieve relevant document chunks.");
  }

  // Step 4: Return matching chunks
  return (data ?? []) as RetrievedChunk[];
}
