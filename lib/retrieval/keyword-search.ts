
import "server-only";

import { supabase } from "@/lib/supabase/server";
import type { RetrievedChunk } from "./vector-search";

export type KeywordRetrievedChunk = RetrievedChunk & {
  rank: number;
};

export async function searchKeywordChunks(
  question: string,
  documentId?: string,
  limit = 5
): Promise<KeywordRetrievedChunk[]> {

  const { data, error } = await supabase.rpc(
    "search_document_chunks",
    {
      search_query: question,
      match_count: limit,
      filter_document_id: documentId ?? null,
    }
  );

  if (error) {
    console.error("Keyword search failed:", error.message);
    throw new Error("Unable to search document keywords.");
  }

  return (data ?? []) as KeywordRetrievedChunk[];
}
