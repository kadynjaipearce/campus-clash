"use server";

import { ai } from "@/lib/secrets";
import { chatJson, models } from "@/lib/openrouter";
import { reports } from "../report-fixtures";
import { suggestionPrompt, suggestionSystem } from "../suggestion-prompt";
import { itemsOf } from "../triage";
import { suggestInput, suggestionOutput } from "./schemas";

// Model-written suggestions for every item on a report, keyed by item id.
// Empty when no key is set or a call fails, so the review keeps the fixture text.
export async function suggestFor(input: unknown): Promise<Partial<Record<string, string>>> {
  const { reportId } = suggestInput.parse(input);
  const report = reports.find((r) => r.id === reportId);
  if (!report || !ai.OPENROUTER_API_KEY) return {};
  const drafted = await Promise.all(
    itemsOf(report).map(async (item) => {
      try {
        const { suggestion } = await chatJson(
          models.suggest,
          [{ role: "system", content: suggestionSystem }, { role: "user", content: suggestionPrompt(report, item) }],
          "suggestion",
          suggestionOutput,
        );
        return [item.id, suggestion] as const;
      } catch (error) {
        console.error(`suggestion failed for ${report.id}:${item.id}`, error);
        return [item.id, undefined] as const;
      }
    }),
  );
  return Object.fromEntries(drafted.filter(([, s]) => s));
}
