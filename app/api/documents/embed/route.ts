import { NextResponse } from "next/server";
import { z } from "zod";

import { supabase } from "@/lib/supabase/server";
import { generateEmbeddings } from "@/lib/ingestion/embeddings";

export const runtime = "nodejs";
export const maxDuration = 60;

const requestSchema = z.object({
  documentId: z.string().uuid(),
});

export async function POST(request: Request) {
  try {
    const body: unknown = await request.json();
    const parsed = requestSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid document ID." },
        { status: 400 }
      );
    }

    const { documentId } = parsed.data;

    const { data: document, error: documentError } =
      await supabase
        .from("documents")
        .select("id, title")
        .eq("id", documentId)
        .single();

    if (documentError || !document) {
      return NextResponse.json(
        { error: "Document not found." },
        { status: 404 }
      );
    }

    const { data: chunks, error: chunksError } =
      await supabase
        .from("document_chunks")
        .select("id, content")
        .eq("document_id", documentId)
        .is("embedding", null)
        .order("chunk_index");

    if (chunksError) {
      throw new Error("Unable to fetch document chunks.");
    }

    if (!chunks || chunks.length === 0) {
      return NextResponse.json({
        success: true,
        message: "All chunks already have embeddings.",
        processedChunks: 0,
      });
    }

    const BATCH_SIZE = 20;
    let processedChunks = 0;

    for (
      let i = 0;
      i < chunks.length;
      i += BATCH_SIZE
    ) {
      const batch = chunks.slice(i, i + BATCH_SIZE);

      const vectors = await generateEmbeddings(
        batch.map((chunk) => chunk.content),
        "RETRIEVAL_DOCUMENT",
        document.title
      );

      const updates = await Promise.all(
        batch.map((chunk, index) =>
          supabase
            .from("document_chunks")
            .update({ embedding: vectors[index] })
            .eq("id", chunk.id)
        )
      );

      const failedUpdate = updates.find(
        (result) => result.error
      );

      if (failedUpdate?.error) {
        throw new Error("Unable to save embeddings.");
      }

      processedChunks += batch.length;
    }

    return NextResponse.json({
      success: true,
      documentId,
      processedChunks,
      dimensions: 768,
    });
  } catch (error) {
    console.error("Embedding generation failed:", error);

    return NextResponse.json(
      { error: "Unable to generate document embeddings." },
      { status: 500 }
    );
  }
}