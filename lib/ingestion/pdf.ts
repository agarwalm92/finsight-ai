import { extractText } from "unpdf";

export type ExtractedPage = {
  pageNumber: number;
  content: string;
};

export async function extractPdfText(
  fileBytes: Uint8Array
): Promise<ExtractedPage[]> {
  const result = await extractText(fileBytes, {
    mergePages: false,
  });

  if (!Array.isArray(result.text)) {
    throw new Error("Unexpected PDF extraction result.");
  }

  return result.text.map((content, index) => ({
    pageNumber: index + 1,
    content: content.trim(),
  }));
}