export type Finding = {
  id: string;
  name: string;
  anchor: string;
  result: string;
  flag?: string;
  reason: string;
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
  findings: readonly Finding[];
};

// shortcut: anchors are hand-written text that exists in each PDF, replace with real extraction when ingest is built.
export const reports: readonly Report[] = [
  {
    id: "sti", file: "/reports/sti-screen.pdf", title: "STI screen", patient: "Synthetic patient", order: "DEMO-106", collected: "5 Dec 2026", ordered: "Chlamydia, gonorrhoea, HIV, syphilis, hepatitis B",
    findings: [
      { id: "chlamydia", name: "Chlamydia", anchor: "Chlamydia trachomatis NAAT", result: "Detected", flag: "Abnormal", reason: "Ordered as chlamydia, matched the report line \"Chlamydia trachomatis NAAT\". The lab flagged it Abnormal: result Detected, reference Not detected." },
      { id: "gonorrhoea", name: "Gonorrhoea", anchor: "Neisseria gonorrhoeae NAAT", result: "Not detected", reason: "Ordered as gonorrhoea, matched \"Neisseria gonorrhoeae NAAT\". The result equals the reference and the lab added no flag." },
      { id: "hiv", name: "HIV", anchor: "HIV Ag/Ab combo", result: "Non-reactive", reason: "Ordered as HIV, matched \"HIV Ag/Ab combo\". The result equals the reference and the lab added no flag." },
      { id: "syphilis", name: "Syphilis", anchor: "Syphilis total antibody", result: "Equivocal", flag: "Repeat sample suggested", reason: "Ordered as syphilis, matched \"Syphilis total antibody\". The lab flagged it: result Equivocal, reference Non-reactive, and its comment on page 2 suggests a repeat sample." },
      { id: "hepb", name: "Hepatitis B", anchor: "Hepatitis B surface antigen", result: "Non-reactive", reason: "Ordered as hepatitis B, matched \"Hepatitis B surface antigen\". The result equals the reference and the lab added no flag." },
    ],
  },
  {
    id: "blood", file: "/reports/blood-panel.pdf", title: "Blood tests", patient: "Synthetic patient", order: "DEMO-101", collected: "5 Dec 2026", ordered: "Ferritin, HbA1c, haemoglobin",
    findings: [
      { id: "hb", name: "Haemoglobin", anchor: "Haemoglobin", result: "131 g/L", reason: "Ordered as haemoglobin, matched \"Haemoglobin\" in the full blood count. 131 g/L is inside the lab range of 120 to 160, no flag." },
      { id: "ferritin", name: "Ferritin", anchor: "Ferritin", result: "12 ug/L", flag: "Low", reason: "Ordered as ferritin, matched \"Ferritin\" in iron studies. The lab flagged it Low: 12 ug/L against a range of 30 to 200." },
      { id: "hba1c", name: "HbA1c", anchor: "HbA1c", result: "48 mmol/mol", flag: "High", reason: "Ordered as HbA1c, matched \"HbA1c\" in glycaemia. The lab flagged it High: 48 mmol/mol against a range below 42." },
    ],
  },
  {
    id: "skin", file: "/reports/skin-biopsy.pdf", title: "Skin biopsy", patient: "Synthetic patient", order: "DEMO-107", collected: "5 Dec 2026", ordered: "Histological diagnosis",
    findings: [
      { id: "diagnosis", name: "Diagnosis", anchor: "Atypical melanocytic proliferation, left forearm.", result: "Atypical melanocytic proliferation", flag: "Margins involved", lines: 2, reason: "Ordered as a histological diagnosis, matched the Diagnosis section. The report states the margins are involved and advises re-excision." },
    ],
  },
];
