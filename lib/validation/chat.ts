
import { z } from "zod";

export const chatRequestSchema = z.object({
  messages: z
    .array(
      z.object({
        id: z.string(),
        role: z.enum(["user", "assistant"]),
        parts: z
          .array(
            z.object({
              type: z.literal("text"),
              text: z.string().max(6000),
            })
          )
          .min(1),
      })
    )
    .min(1)
    .max(30),
});

export type ChatRequest = z.infer<typeof chatRequestSchema>;
