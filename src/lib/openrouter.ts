import { z } from "zod";
import { ai } from "@/lib/secrets";

// Sonnet writes the suggestions; a model from another family grades them in tests/ai.
export const models = { suggest: "anthropic/claude-sonnet-5.5", judge: "google/gemini-3-flash-preview" } as const;

type Message = { role: "system" | "user"; content: string };

// One chat completion that must answer with JSON matching the schema. Throws on HTTP errors or output that does not parse.
export async function chatJson<T>(model: string, messages: Message[], name: string, schema: z.ZodType<T>): Promise<T> {
  if (!ai.OPENROUTER_API_KEY) throw new Error("OPENROUTER_API_KEY is not set");
  const { $schema: _, ...jsonSchema } = z.toJSONSchema(schema);
  const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    headers: { Authorization: `Bearer ${ai.OPENROUTER_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ model, messages, response_format: { type: "json_schema", json_schema: { name, strict: true, schema: jsonSchema } } }),
    signal: AbortSignal.timeout(60_000),
  });
  if (!res.ok) throw new Error(`OpenRouter ${res.status}: ${(await res.text()).slice(0, 300)}`);
  const body = (await res.json()) as { choices?: { message?: { content?: string | null } }[] };
  return schema.parse(JSON.parse(body.choices?.[0]?.message?.content ?? ""));
}
