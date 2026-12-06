import { z } from "zod";

const schema = z.object({
  // Server-only
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  DATABASE_URL: z.string().url(),
  SUPABASE_SECRET_KEY: z.string().min(1),

  // Public (available on client + server)
  NEXT_PUBLIC_SUPABASE_URL: z.string().url(),
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: z.string().min(1),
});

// Optional AI settings, checked on their own so pages that never touch the database run without it.
const aiSchema = z.object({
  // Empty means off: suggestions fall back to the fixture text.
  OPENROUTER_API_KEY: z.string().optional().transform((v) => v || undefined),
});

function parse<T extends z.ZodType>(s: T): z.infer<T> {
  const parsed = s.safeParse(process.env);
  if (parsed.success) return parsed.data;
  const lines = Object.entries(z.flattenError(parsed.error).fieldErrors)
    .map(([key, msgs]) => `  ${key}: ${(msgs as string[] | undefined)?.join(", ")}`)
    .join("\n");
  throw new Error(`Invalid environment variables:\n${lines}`);
}

let server: z.infer<typeof schema> | undefined;
// Database and Supabase settings, validated the first time code that needs them runs.
export const serverEnv = () => (server ??= parse(schema));

export const ai = parse(aiSchema);
