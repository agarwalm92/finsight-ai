import { google } from "@ai-sdk/google";

import {
  convertToModelMessages,
  createUIMessageStreamResponse,
  streamText,
  toUIMessageStream,
  type UIMessage,
} from "ai";

import { chatRequestSchema } from "@/lib/validation/chat";

export const runtime = "nodejs";
export const maxDuration = 30;

export async function POST(request: Request) {
  try {
    // 1. Parse incoming request
    const body: unknown = await request.json();

    // 2. Validate request
    const parsed = chatRequestSchema.safeParse(body);

    if (!parsed.success) {
      return Response.json(
        { error: "Invalid chat request." },
        { status: 400 }
      );
    }

    // 3. Convert UI messages to model messages
    const messages = await convertToModelMessages(
      parsed.data.messages as UIMessage[]
    );

    // 4. Start Gemini streaming
    const result = streamText({
      model: google(
        process.env.GEMINI_MODEL ?? "gemini-3.5-flash-lite"
      ),

      system: `
        You are FinSight AI, an enterprise regulatory
        intelligence assistant.

        For now, you are operating in general
        conversational mode.

        Be accurate, concise and transparent.

        Do not invent regulatory references,
        document citations or financial facts.

        If you do not know something, say so.

        Do not present yourself as a legal or
        financial compliance authority.
      `,

      messages,
      maxOutputTokens: 800,
      onError({ error }) {
        console.error("Gemini streaming error:", error);
      },
    });

    // 5. Return a streaming UI response
    return createUIMessageStreamResponse({
      stream: toUIMessageStream({
        stream: result.stream,
      }),
    });

  } catch (error) {
    console.error("Chat API error:", error);

    return Response.json(
      { error: "Unable to process chat request." },
      { status: 500 }
    );
  }
}
