import { NextResponse } from "next/server";
import { supabase } from "@/lib/supabase/server";
import { extractPdfText } from "@/lib/ingestion/pdf";
import { createChunks } from "@/lib/ingestion/chunk";

export const runtime = "nodejs";
export const maxDuration = 60;

const MAX_FILE_SIZE = 10 * 1024 * 1024;
const MAX_PAGES = 100;

export async function POST(request: Request) {
  let documentId: string | undefined;

  try {
    const formData = await request.formData();

    const file = formData.get("file");
    const regulator = formData.get("regulator");
    const title = formData.get("title");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "Please provide a PDF file." },
        { status: 400 }
      );
    }

    if (file.size === 0 || file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { error: "PDF must be between 1 byte and 10 MB." },
        { status: 400 }
      );
    }

    if (regulator !== "RBI" && regulator !== "SEBI") {
      return NextResponse.json(
        { error: "Regulator must be RBI or SEBI." },
        { status: 400 }
      );
    }

    const documentTitle =
      typeof title === "string" && title.trim()
        ? title.trim().slice(0, 200)
        : file.name.slice(0, 200);

    const fileBytes = new Uint8Array(
      await file.arrayBuffer()
    );

    const signature = new TextDecoder().decode(
      fileBytes.slice(0, 5)
    );

    if (signature !== "%PDF-") {
      return NextResponse.json(
        { error: "Invalid PDF file." },
        { status: 400 }
      );
    }

    // Extract text page by page.
    const pages = await extractPdfText(fileBytes);

    if (pages.length > MAX_PAGES) {
      return NextResponse.json(
        { error: "PDF cannot exceed 100 pages." },
        { status: 400 }
      );
    }

    const pagesWithText = pages.filter(
      (page) => page.content.length > 0
    );

    if (pagesWithText.length === 0) {
      return NextResponse.json(
        {
          error:
            "No extractable text found. This may be a scanned PDF; OCR is not supported yet.",
        },
        { status: 422 }
      );
    }

    const chunks = createChunks(pagesWithText);

    if (chunks.length === 0) {
      return NextResponse.json(
        { error: "Unable to create document chunks." },
        { status: 422 }
      );
    }

    // Create document record.
    const { data: document, error: documentError } =
      await supabase
        .from("documents")
        .insert({
          title: documentTitle,
          regulator,
          file_name: file.name.slice(0, 255),
          status: "processing",
        })
        .select("id")
        .single();

    if (documentError || !document) {
      throw new Error("Unable to create document record.");
    }

    documentId = document.id;

    // Store chunks in batches.
    const BATCH_SIZE = 100;

    for (
      let i = 0;
      i < chunks.length;
      i += BATCH_SIZE
    ) {
      const batch = chunks.slice(i, i + BATCH_SIZE);

      const rows = batch.map((chunk) => ({
        document_id: documentId,
        content: chunk.content,
        page_number: chunk.pageNumber,
        chunk_index: chunk.chunkIndex,
      }));

      const { error } = await supabase
        .from("document_chunks")
        .insert(rows);

      if (error) {
        throw new Error("Unable to save document chunks.");
      }
    }

    const { error: updateError } = await supabase
      .from("documents")
      .update({ status: "completed" })
      .eq("id", documentId);

    if (updateError) {
      throw new Error("Unable to update document status.");
    }

    return NextResponse.json(
      {
        success: true,
        documentId,
        title: documentTitle,
        totalPages: pages.length,
        pagesWithText: pagesWithText.length,
        totalChunks: chunks.length,
        preview: chunks[0].content.slice(0, 300),
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Document ingestion failed:", error);

    if (documentId) {
      await supabase
        .from("document_chunks")
        .delete()
        .eq("document_id", documentId);

      await supabase
        .from("documents")
        .update({ status: "failed" })
        .eq("id", documentId);
    }

    return NextResponse.json(
      { error: "Document ingestion failed." },
      { status: 500 }
    );
  }
}