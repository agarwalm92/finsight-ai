
import { z } from "zod";
//import { searchSimilarChunks } from "@/lib/retrieval/vector-search";
import { searchHybridChunks } from "@/lib/retrieval/hybrid-search";

const searchSchema = z.object({
  question: z.string().trim().min(3).max(2000),
  documentId: z.string().uuid().optional(),
  limit: z.number().int().min(1).max(20).optional(),
});

export async function POST(request: Request) {
  // Step 1: Read incoming JSON
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return Response.json(
      { error: "Invalid JSON body." },
      { status: 400 }
    );
  }

  // Step 2: Validate the request
  const validation = searchSchema.safeParse(body);

  if (!validation.success) {
    return Response.json(
      {
        error: "Invalid search request.",
        details: validation.error.flatten(),
      },
      { status: 400 }
    );
  }

  const { question, documentId, limit } = validation.data;

  // Step 3: Perform semantic search
  try {
    const results = await searchHybridChunks(
      question,
      documentId,
      limit
    );

    // Step 4: Return results
    return Response.json({
      count: results.length,
      results,
    });
  } catch (error) {
    console.error("Search API error:", error);

    return Response.json(
      { error: "Search failed. Please try again." },
      { status: 500 }
    );
  }
}
