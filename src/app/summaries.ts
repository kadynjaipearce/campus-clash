// The model's short read of what a report's findings mean for the reviewer.
// shortcut: hand-written demo text, replace with the model output when ingest is built.
export const summaries: Readonly<Record<string, string>> = {
  sti: "Chlamydia is detected on a routine screen and the syphilis antibody is equivocal, so the lab wants a repeat sample. Your note says the patient declined bloods, but the lab received serum, so the note and the sample disagree.",
  blood: "Ferritin has fallen from 25 to 12 despite oral iron and HbA1c has risen to 48, so the note's assumption that iron is improving is wrong. Both results need a clinical review.",
  skin: "Atypical melanocytic proliferation on the left forearm with margins involved, so re-excision is needed. Your note records a punch biopsy of the right forearm; the report says a 14 mm ellipse from the left.",
  annual: "eGFR has fallen to 54 and LDL has risen to 4.9 in a treated hypertensive ex-smoker. Urine ACR, vitamin D and TSH are within range. The note records type 2 diabetes, but HbA1c is 38 and has been normal for three years.",
  wound: "Heavy Staphylococcus aureus from the wound is resistant to flucloxacillin, the antibiotic the patient is taking, and blood cultures are negative at five days. Change the antibiotic today.",
  colon: "pT3 pN1b sigmoid adenocarcinoma with extramural venous invasion and a circumferential margin under 1 mm. Raise it at the MDT on 12 Dec; adjuvant chemotherapy is likely.",
};
