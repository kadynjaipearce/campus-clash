export type Finding = {
  id: string;
  name: string;
  anchor: string;
  result: string;
  flag?: string;
  reason: string;
  suggestion?: string;
  lines?: number;
};

export type Report = {
  id: string;
  file: string;
  title: string;
  ordered: string;
  patient: string;
  order: string;
  collected: string;
  whyOrdered: string;
  previousVisit: { date: string; summary: string };
  findings: readonly Finding[];
};

// shortcut: anchors are hand-written text that exists in each PDF, replace with real extraction when ingest is built.
export const reports: readonly Report[] = [
  {
    id: "sti", file: "/reports/sti-screen.pdf", title: "STI screen", patient: "Synthetic patient", order: "DEMO-106", collected: "5 Dec 2026", ordered: "Chlamydia, gonorrhoea, HIV, syphilis, hepatitis B",
    whyOrdered: "Routine sexual health check requested by the patient after a new partner. No symptoms reported.",
    previousVisit: { date: "12 Nov 2026", summary: "Contraception review. Last STI screen 14 months ago, all negative. Hepatitis B vaccinated in 2019." },
    findings: [
      { id: "chlamydia", name: "Chlamydia", anchor: "Chlamydia trachomatis NAAT", result: "Detected", flag: "Abnormal", reason: "Ordered as chlamydia, matched the report line \"Chlamydia trachomatis NAAT\". The lab flagged it Abnormal: result Detected, reference Not detected.", suggestion: "Positive chlamydia on a routine screen. Contact the patient to arrange treatment and partner notification." },
      { id: "gonorrhoea", name: "Gonorrhoea", anchor: "Neisseria gonorrhoeae NAAT", result: "Not detected", reason: "Ordered as gonorrhoea, matched \"Neisseria gonorrhoeae NAAT\". The result equals the reference and the lab added no flag." },
      { id: "hiv", name: "HIV", anchor: "HIV Ag/Ab combo", result: "Non-reactive", reason: "Ordered as HIV, matched \"HIV Ag/Ab combo\". The result equals the reference and the lab added no flag." },
      { id: "syphilis", name: "Syphilis", anchor: "Syphilis total antibody", result: "Equivocal", flag: "Repeat sample suggested", reason: "Ordered as syphilis, matched \"Syphilis total antibody\". The lab flagged it: result Equivocal, reference Non-reactive, and its comment on page 2 suggests a repeat sample.", suggestion: "Equivocal syphilis antibody with no symptoms. Follow the lab advice and request a repeat sample in two weeks." },
      { id: "hepb", name: "Hepatitis B", anchor: "Hepatitis B surface antigen", result: "Non-reactive", reason: "Ordered as hepatitis B, matched \"Hepatitis B surface antigen\". The result equals the reference and the lab added no flag." },
    ],
  },
  {
    id: "blood", file: "/reports/blood-panel.pdf", title: "Blood tests", patient: "Synthetic patient", order: "DEMO-101", collected: "5 Dec 2026", ordered: "Ferritin, HbA1c, haemoglobin",
    whyOrdered: "Tiredness for three months and a family history of type 2 diabetes.",
    previousVisit: { date: "3 Sep 2026", summary: "Ferritin 25 ug/L (low) and HbA1c 44 mmol/mol. Started oral iron, advised diet changes, recheck in three months." },
    findings: [
      { id: "hb", name: "Haemoglobin", anchor: "Haemoglobin", result: "131 g/L", reason: "Ordered as haemoglobin, matched \"Haemoglobin\" in the full blood count. 131 g/L is inside the lab range of 120 to 160, no flag." },
      { id: "ferritin", name: "Ferritin", anchor: "Ferritin", result: "12 ug/L", flag: "Low", reason: "Ordered as ferritin, matched \"Ferritin\" in iron studies. The lab flagged it Low: 12 ug/L against a range of 30 to 200.", suggestion: "Ferritin lower than September (25 to 12) despite oral iron. Review adherence and consider further investigation." },
      { id: "hba1c", name: "HbA1c", anchor: "HbA1c", result: "48 mmol/mol", flag: "High", reason: "Ordered as HbA1c, matched \"HbA1c\" in glycaemia. The lab flagged it High: 48 mmol/mol against a range below 42.", suggestion: "HbA1c up from 44 to 48, now in the range the lab flags. Book a review to discuss diabetes diagnosis and next steps." },
    ],
  },
  {
    id: "skin", file: "/reports/skin-biopsy.pdf", title: "Skin biopsy", patient: "Synthetic patient", order: "DEMO-107", collected: "5 Dec 2026", ordered: "Histological diagnosis",
    whyOrdered: "Pigmented lesion on the left forearm that changed shape over six months. Punch biopsy taken in clinic.",
    previousVisit: { date: "21 Nov 2026", summary: "Skin check. Dermoscopy showed an asymmetric lesion, biopsy booked. No prior skin cancer." },
    findings: [
      { id: "diagnosis", name: "Diagnosis", anchor: "Atypical melanocytic proliferation, left forearm.", result: "Atypical melanocytic proliferation", flag: "Margins involved", lines: 2, reason: "Ordered as a histological diagnosis, matched the Diagnosis section. The report states the margins are involved and advises re-excision.", suggestion: "Atypical lesion with involved margins. Refer for re-excision and discuss at the skin cancer meeting." },
    ],
  },
];
