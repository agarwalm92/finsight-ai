import type { ExtractedPage } from "./pdf";

export type DocumentChunk = {
  content: string;
  pageNumber: number;
  chunkIndex: number;
};

const CHUNK_SIZE = 1200;
const CHUNK_OVERLAP = 200;

export function createChunks(
  pages: ExtractedPage[]
): DocumentChunk[] {
  const chunks: DocumentChunk[] = [];
  let chunkIndex = 0;

  for (const page of pages) {
    const text = page.content.replace(/\s+/g, " ").trim();

    if (!text) continue;

    let start = 0;

    while (start < text.length) {
      let end = Math.min(start + CHUNK_SIZE, text.length);

      // Prefer ending at a word boundary.
      if (end < text.length) {
        const boundary = text.lastIndexOf(" ", end);

        if (boundary > start + CHUNK_SIZE * 0.6) {
          end = boundary;
        }
      }

      const content = text.slice(start, end).trim();

      if (content) {
        chunks.push({
          content,
          pageNumber: page.pageNumber,
          chunkIndex,
        });

        chunkIndex++;
      }

      if (end >= text.length) break;

      start = Math.max(end - CHUNK_OVERLAP, start + 1);

      // Avoid starting in the middle of a word.
      while (start < text.length && text[start] !== " ") {
        start++;
      }
      start++;
    }
  }

  return chunks;
}