import { z } from "zod";

const text = (max: number) => z.string().trim().max(max);

// What the upload form sends: the GP's notes in one box and the result rows the browser read from the PDF.
export const uploadInput = z.strictObject({
  notes: text(6000).min(1),
  rows: z.array(z.strictObject({
    page: z.number().int().min(1),
    label: text(200).min(1),
    result: text(50).min(1),
    flag: text(50).optional(),
    units: text(50),
    reference: text(100),
  })).min(1).max(3000),
});
