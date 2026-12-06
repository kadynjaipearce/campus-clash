import type { Finding } from "./report-fixtures";

// A note check is a sentence from the clinician's own note that the report contradicts, with the PDF line that proves it.
export type Item = Finding & { kind?: "note"; claim?: string };

// shortcut: notes and checks are hand-written, the LLM will compare the real note to the report when ingest is built.
export const clinicalNotes: Partial<Record<string, string>> = {
  sti: "New partner, no symptoms. Urine sample only. Patient declined bloods. Expect a negative screen.",
  blood: "Tired for three months. Iron deficiency improving on oral iron. Recheck ferritin and HbA1c.",
  annual: "Annual review. Blood pressure controlled on ramipril. Father had a heart attack at 61. Type 2 diabetes, diet controlled. Check kidneys and cholesterol.",
  skin: "Changing pigmented lesion. Punch biopsy taken from the right forearm. Likely benign naevus.",
};

export const noteChecks: Partial<Record<string, readonly Item[]>> = {
  sti: [
    {
      id: "note-bloods", kind: "note", name: "Bloods declined", claim: "Patient declined bloods.", anchor: "Specimen types",
      result: "The lab received urine and serum",
      reason: "Your note says bloods were declined, but the specimen list shows serum, and the report includes HIV, syphilis and hepatitis B blood tests. Either the note is wrong or the sample belongs to someone else.",
      suggestion: "Bloods were taken after the consultation. Correct the note to record that serum was collected.",
    },
  ],
  annual: [
    {
      id: "note-diabetes", kind: "note", name: "Diabetes in the note", claim: "Type 2 diabetes, diet controlled.", anchor: "Glycated haemoglobin",
      result: "HbA1c 38 and fasting glucose 5.3, both normal",
      reason: "Your note records type 2 diabetes. On page 4 his HbA1c is 38 and fasting glucose 5.3, both in the normal range, and his HbA1c has stayed between 36 and 38 for three years. Nothing in the report supports diabetes, and the label changes how his heart risk is calculated.",
      suggestion: "No evidence of diabetes on this or earlier results. Remove type 2 diabetes from the note and problem list.",
    },
  ],
  blood: [
    {
      id: "note-iron", kind: "note", name: "Iron improving", claim: "Iron deficiency improving on oral iron.", anchor: "Transferrin saturation",
      result: "Ferritin fell from 25 to 12, saturation low at 14%",
      reason: "Your note assumes iron stores are recovering. The report shows ferritin lower than in September and a low transferrin saturation, so the iron deficiency is worse, not better.",
      suggestion: "Iron deficiency has worsened despite oral iron. Correct the note and look for ongoing loss or poor absorption.",
    },
  ],
  skin: [
    {
      id: "note-side", kind: "note", name: "Biopsy side", claim: "Punch biopsy taken from the right forearm.", anchor: "Pigmented lesion, left forearm, changed over six months.",
      result: "The request and report both say left forearm",
      reason: "Your note records the right forearm. The clinical details and the diagnosis both say left. A wrong side in the note can send the re-excision to the wrong arm.",
      suggestion: "The lesion was on the left forearm. Correct the note before booking re-excision.",
    },
    {
      id: "note-procedure", kind: "note", name: "Procedure type", claim: "Punch biopsy taken from the right forearm.", anchor: "Received in formalin: one skin ellipse 14 x 6 x 4 mm.",
      result: "The lab received a 14 mm skin ellipse",
      reason: "Your note says punch biopsy, but a 14 x 6 mm ellipse is an excision. The procedure in the note does not match the specimen.",
      suggestion: "An elliptical excision was done, not a punch biopsy. Correct the procedure in the note.",
    },
  ],
};
