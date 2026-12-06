import { z } from "zod";

export const suggestInput = z.strictObject({ reportId: z.string().min(1).max(40) });

export const suggestionOutput = z.strictObject({ suggestion: z.string() });
