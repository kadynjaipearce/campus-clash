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
  priority: number;
  // What the report says matters. The inbox urgency level is computed from review load and wait.
  urgency: string;
  // Days since the report arrived at the lab without sign-off.
  waiting: number;
  findings: readonly Finding[];
};

// shortcut: priority and urgency are hand-set triage, replace with rules or model triage later.
// shortcut: anchors are hand-written text that exists in each PDF, replace with real extraction when ingest is built.
export const reports: readonly Report[] = [
  {
    id: "sti", priority: 4, urgency: "Chlamydia detected, note conflict", file: "/reports/sti-screen.pdf", title: "STI screen", patient: "Synthetic patient", order: "DEMO-106", collected: "5 Dec 2026", waiting: 2, ordered: "Chlamydia, gonorrhoea, HIV, syphilis, hepatitis B",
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
    id: "blood", priority: 5, urgency: "Iron worse than the note says", file: "/reports/blood-panel.pdf", title: "Blood tests", patient: "Synthetic patient", order: "DEMO-101", collected: "5 Dec 2026", waiting: 4, ordered: "Ferritin, HbA1c, haemoglobin",
    whyOrdered: "Tiredness for three months and a family history of type 2 diabetes.",
    previousVisit: { date: "3 Sep 2026", summary: "Ferritin 25 ug/L (low) and HbA1c 44 mmol/mol. Started oral iron, advised diet changes, recheck in three months." },
    findings: [
      { id: "hb", name: "Haemoglobin", anchor: "Haemoglobin", result: "131 g/L", reason: "Ordered as haemoglobin, matched \"Haemoglobin\" in the full blood count. 131 g/L is inside the lab range of 120 to 160, no flag." },
      { id: "ferritin", name: "Ferritin", anchor: "Ferritin", result: "12 ug/L", flag: "Low", reason: "Ordered as ferritin, matched \"Ferritin\" in iron studies. The lab flagged it Low: 12 ug/L against a range of 30 to 200.", suggestion: "Ferritin lower than September (25 to 12) despite oral iron. Review adherence and consider further investigation." },
      { id: "hba1c", name: "HbA1c", anchor: "HbA1c", result: "48 mmol/mol", flag: "High", reason: "Ordered as HbA1c, matched \"HbA1c\" in glycaemia. The lab flagged it High: 48 mmol/mol against a range below 42.", suggestion: "HbA1c up from 44 to 48, now in the range the lab flags. Book a review to discuss diabetes diagnosis and next steps." },
    ],
  },
  {
    id: "skin", priority: 3, urgency: "Margins involved, site conflict in note", file: "/reports/skin-biopsy.pdf", title: "Skin biopsy", patient: "Synthetic patient", order: "DEMO-107", collected: "5 Dec 2026", waiting: 1, ordered: "Histological diagnosis",
    whyOrdered: "Pigmented lesion on the left forearm that changed shape over six months. Punch biopsy taken in clinic.",
    previousVisit: { date: "21 Nov 2026", summary: "Skin check. Dermoscopy showed an asymmetric lesion, biopsy booked. No prior skin cancer." },
    findings: [
      { id: "diagnosis", name: "Diagnosis", anchor: "Atypical melanocytic proliferation, left forearm.", result: "Atypical melanocytic proliferation", flag: "Margins involved", lines: 2, reason: "Ordered as a histological diagnosis, matched the Diagnosis section. The report states the margins are involved and advises re-excision.", suggestion: "Atypical lesion with involved margins. Refer for re-excision and discuss at the skin cancer meeting." },
    ],
  },
  {
    id: "annual", priority: 6, urgency: "eGFR and LDL flagged", file: "/reports/annual-health-check.pdf", title: "Annual health check", patient: "Synthetic patient", order: "DEMO-108", collected: "5 Dec 2026", waiting: 3, ordered: "eGFR, vitamin D, LDL cholesterol, TSH",
    whyOrdered: "Annual review for treated hypertension. Ex-smoker with a father who had a heart attack at 61.",
    previousVisit: { date: "28 Nov 2025", summary: "Blood pressure controlled on ramipril. eGFR 68 and LDL cholesterol 3.9 mmol/L. Advised diet changes, recheck in a year." },
    findings: [
      { id: "egfr", name: "eGFR", anchor: "eGFR (CKD-EPI 2021)", result: "54 mL/min/1.73m2", flag: "Low", reason: "Ordered as eGFR, matched \"eGFR (CKD-EPI 2021)\" in electrolytes, urea and creatinine. The lab flagged it Low: 54 against a range above 60.", suggestion: "eGFR down from 68 to 54 on an ACE inhibitor. Repeat creatinine and urine ACR within three months and review medicines that affect the kidneys." },
      { id: "vitd", name: "Vitamin D", anchor: "25-hydroxy vitamin D", result: "62 nmol/L", reason: "Ordered as vitamin D, matched \"25-hydroxy vitamin D\". 62 nmol/L is inside the lab range of 50 to 150, no flag." },
      { id: "ldl", name: "LDL cholesterol", anchor: "LDL cholesterol (calculated)", result: "4.9 mmol/L", flag: "High", reason: "Ordered as LDL cholesterol, matched \"LDL cholesterol (calculated)\" in lipid studies. The lab flagged it High: 4.9 mmol/L against a target below 3.5.", suggestion: "LDL up from 3.9 to 4.9 despite diet advice, with a family history. Calculate absolute cardiovascular risk and discuss starting a statin." },
      { id: "acr", name: "Urine albumin to creatinine ratio", anchor: "Albumin to creatinine ratio", result: "2.0 mg/mmol", reason: "Part of the annual panel, matched \"Albumin to creatinine ratio\" in the urine studies on page 3. 2.0 mg/mmol is below the lab limit of 2.5, no flag, so there is no sign of protein leaking from the kidneys." },
      { id: "tsh", name: "TSH", anchor: "Thyroid stimulating hormone", result: "1.8 mIU/L", reason: "Ordered as TSH, matched \"Thyroid stimulating hormone\" in thyroid function. 1.8 mIU/L is inside the lab range of 0.4 to 4.0, no flag." },
    ],
  },
  {
    id: "wound", priority: 1, urgency: "MRSA, resistant to current antibiotic", file: "/reports/wound-culture.pdf", title: "Wound culture", patient: "Synthetic patient", order: "DEMO-109", collected: "5 Dec 2026", waiting: 0, ordered: "Blood cultures (2 sets), wound swab MCS",
    whyOrdered: "Cellulitis around a non-healing left shin wound with fever of 38.4 C. Started on flucloxacillin the day before.",
    previousVisit: { date: "14 Nov 2026", summary: "Diabetes review. Small left shin wound after a fall, dressed by the practice nurse. HbA1c 61 mmol/mol." },
    findings: [
      { id: "swab", name: "Wound swab", anchor: "Wound swab culture, left shin", result: "Heavy growth S. aureus", flag: "Abnormal", reason: "Ordered as wound swab MCS, matched \"Wound swab culture, left shin\". The lab flagged it Abnormal: heavy growth of Staphylococcus aureus with pus cells on the Gram stain.", suggestion: "Heavy S. aureus growth with pus cells supports a true wound infection. Check the susceptibility results before choosing an antibiotic." },
      { id: "fluclox", name: "Flucloxacillin", anchor: "Flucloxacillin (cefoxitin screen)", result: "Resistant", flag: "MRSA", reason: "Matched \"Flucloxacillin (cefoxitin screen)\" in the S. aureus susceptibility table. The lab flagged it MRSA: the isolate is resistant to flucloxacillin, the antibiotic the patient is taking.", suggestion: "MRSA resistant to the current flucloxacillin. Contact the patient today to switch to doxycycline or co-trimoxazole per the susceptibilities." },
      { id: "bloodcx", name: "Blood cultures", anchor: "Blood culture sets 1 and 2", result: "No growth at 5 days", reason: "Ordered as blood cultures, matched \"Blood culture sets 1 and 2\". No growth after five days of incubation and the lab added no flag." },
    ],
  },
  {
    id: "colon", priority: 2, urgency: "Margin under 1 mm, MDT on 12 Dec", file: "/reports/colon-resection.pdf", title: "Colon resection", patient: "Synthetic patient", order: "DEMO-110", collected: "5 Dec 2026", waiting: 6, ordered: "Histological diagnosis, margins, staging, mismatch repair",
    whyOrdered: "Sigmoid adenocarcinoma found on colonoscopy. Laparoscopic sigmoid colectomy on 5 Dec 2026 with an indeterminate peritoneal nodule.",
    previousVisit: { date: "30 Oct 2026", summary: "Colonoscopy biopsy showed adenocarcinoma. Staging CT showed no distant spread. Referred for surgery." },
    findings: [
      { id: "colondx", name: "Diagnosis", anchor: "A. Sigmoid colon, colectomy: moderately differentiated adenocarcinoma, pT3 pN1b.", result: "Adenocarcinoma pT3 pN1b", reason: "Ordered as a histological diagnosis, matched the Diagnosis section. Two of 21 lymph nodes are involved. The doughnuts and the peritoneal nodule show no malignancy." },
      { id: "crm", name: "Circumferential margin", anchor: "Circumferential margin: 0.8 mm (tumour within 1 mm, block A6)", result: "0.8 mm", flag: "Within 1 mm", reason: "Ordered as margins, matched the synoptic line \"Circumferential margin\". The report states tumour lies within 1 mm of the margin, which its comment treats as positive for prognosis.", suggestion: "Close circumferential margin under 1 mm. Make sure it is raised at the colorectal MDT on 12 Dec 2026." },
      { id: "lvi", name: "Lymphovascular invasion", anchor: "Lymphovascular invasion: Present (extramural venous invasion, block A4)", result: "Present", flag: "EMVI present", reason: "Ordered as staging, matched the synoptic line \"Lymphovascular invasion\". The report states extramural venous invasion is present, an adverse prognostic factor.", suggestion: "Extramural venous invasion with node-positive disease. Expect an adjuvant chemotherapy referral from the MDT." },
      { id: "mmr", name: "Mismatch repair", anchor: "Mismatch repair protein summary", result: "Proficient (pMMR)", reason: "Ordered as mismatch repair status, matched \"Mismatch repair protein summary\" in immunohistochemistry. All four proteins are retained, no flag." },
    ],
  },
];
