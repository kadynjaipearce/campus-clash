// Generates synthetic lab reports into public/reports. Run: node scripts/make-sample-reports.mjs
import fs from "node:fs";
import PDFDocument from "pdfkit";

const ink = "#1D1A17";
const cols = [48, 250, 340, 400, 500];

function start(file, lab, title, patient) {
  const doc = new PDFDocument({ size: "A4", margin: 48, bufferPages: true });
  doc.pipe(fs.createWriteStream(`public/reports/${file}`));
  const header = () => {
    doc.font("Helvetica-Bold").fontSize(9).fillColor(ink).text(lab, 48, 30, { lineBreak: false });
    doc.font("Helvetica").text("SYNTHETIC REPORT - DEMO DATA ONLY", 330, 30, { width: 217, align: "right", lineBreak: false });
    doc.moveTo(48, 44).lineTo(547, 44).strokeColor(ink).lineWidth(0.5).stroke();
    doc.y = 62;
  };
  doc.on("pageAdded", header);
  header();
  doc.font("Helvetica-Bold").fontSize(17).fillColor(ink).text(title, 48, 62);
  doc.moveDown(0.3).font("Helvetica").fontSize(9.5);
  for (const line of patient) doc.text(line, 48);
  doc.moveDown(0.8);
  return doc;
}

function table(doc, name, rows, heads = ["Test", "Result", "Flag", "Units", "Reference"]) {
  if (doc.y > 700) doc.addPage();
  doc.font("Helvetica-Bold").fontSize(10.5).fillColor(ink).text(name.toUpperCase(), 48, doc.y + 6);
  doc.moveTo(48, doc.y + 2).lineTo(547, doc.y + 2).lineWidth(0.5).stroke();
  doc.moveDown(0.5);
  doc.font("Helvetica-Bold").fontSize(8).fillColor("#555");
  const head = doc.y;
  heads.forEach((h, i) => doc.text(h, cols[i], head, { lineBreak: false }));
  doc.y = head + 13;
  for (const [test, result, flag = "", units = "", ref = ""] of rows) {
    if (doc.y > 760) doc.addPage();
    const y = doc.y;
    doc.font("Helvetica").fontSize(9.5).fillColor(ink).text(test, cols[0], y, { lineBreak: false });
    doc.font(flag ? "Helvetica-Bold" : "Helvetica").text(result, cols[1], y, { lineBreak: false });
    doc.text(flag, cols[2], y, { lineBreak: false });
    doc.font("Helvetica").text(units, cols[3], y, { lineBreak: false });
    doc.text(ref, cols[4], y, { lineBreak: false });
    doc.y = y + 15;
  }
  doc.moveDown(0.6);
}

function notes(doc, name, text) {
  if (doc.y > 680) doc.addPage();
  doc.font("Helvetica-Bold").fontSize(10.5).text(name.toUpperCase(), 48, doc.y + 6);
  doc.moveTo(48, doc.y + 2).lineTo(547, doc.y + 2).lineWidth(0.5).stroke();
  doc.moveDown(0.5).font("Helvetica").fontSize(9.5);
  for (const line of text) {
    if (doc.y > 770) doc.addPage().font("Helvetica").fontSize(9.5).fillColor(ink);
    doc.text(line, 48, doc.y, { lineBreak: false });
    doc.y += 14;
  }
  doc.moveDown(0.6);
}

// Wrapped paragraphs for long narrative text. Anchors must not live here: use notes() or table() for those.
function prose(doc, name, paras) {
  if (doc.y > 680) doc.addPage();
  doc.font("Helvetica-Bold").fontSize(10.5).fillColor(ink).text(name.toUpperCase(), 48, doc.y + 6);
  doc.moveTo(48, doc.y + 2).lineTo(547, doc.y + 2).lineWidth(0.5).stroke();
  doc.moveDown(0.5);
  for (const p of paras) {
    doc.font("Helvetica").fontSize(9.5).fillColor(ink);
    if (doc.y + doc.heightOfString(p, { width: 499 }) > 780) doc.addPage().font("Helvetica").fontSize(9.5).fillColor(ink);
    doc.text(p, 48, doc.y, { width: 499 });
    doc.moveDown(0.4);
  }
  doc.moveDown(0.4);
}

function finish(doc) {
  const range = doc.bufferedPageRange();
  for (let i = 0; i < range.count; i++) {
    doc.switchToPage(i);
    doc.page.margins.bottom = 0;
    doc.font("Helvetica").fontSize(8).fillColor("#555").text(`Page ${i + 1} of ${range.count}`, 48, 800, { width: 499, align: "right", lineBreak: false });
  }
  doc.end();
}

const who = (order, tests) => ["Patient: Synthetic patient (not a real person)", "DOB: 01 Jan 2000   Sex: Not stated", `Order number: ${order}`, "Requesting practice: Campus Health Clinic", `Collected: 5 December 2026   Reported: 5 December 2026`, `Requested: ${tests}`];
const filler = (n, p) => Array.from({ length: n }, (_, i) => [`${p} marker ${i + 1}`, String(80 + i * 3), "", "units", "70 - 120"]);

// 1. STI screen
{
  const doc = start("sti-screen.pdf", "Synthetic Pathology Laboratory", "Sexual health screen", who("DEMO-106", "Chlamydia, gonorrhoea, HIV, syphilis, hepatitis B"));
  table(doc, "Specimen details", [["Specimen types", "Urine, serum"], ["Received at lab", "5 Dec 2026 13:42"], ["Condition", "Acceptable"]]);
  table(doc, "General chemistry", [["Creatinine", "74", "", "umol/L", "45 - 90"], ["ALT", "22", "", "U/L", "< 35"], ["Haemoglobin", "138", "", "g/L", "120 - 160"], ...filler(8, "Chem")]);
  table(doc, "Laboratory methods", [["Nucleic acid tests", "Real-time PCR"], ["Serology", "Immunoassay"], ...filler(6, "QC")]);
  table(doc, "Sexual health screen", [
    ["Chlamydia trachomatis NAAT", "DETECTED", "Abnormal", "", "Not detected"],
    ["Neisseria gonorrhoeae NAAT", "Not detected", "", "", "Not detected"],
    ["HIV Ag/Ab combo", "Non-reactive", "", "", "Non-reactive"],
    ["Syphilis total antibody", "Equivocal", "Repeat", "", "Non-reactive"],
    ["Hepatitis B surface antigen", "Non-reactive", "", "", "Non-reactive"],
  ]);
  notes(doc, "Laboratory comments", ["Syphilis result equivocal: a repeat sample is suggested by the laboratory.", "Results authorised by synthetic pathologist.", "Retain this report with the patient record."]);
  finish(doc);
}

// 2. Blood tests
{
  const doc = start("blood-panel.pdf", "Synthetic Pathology Laboratory", "Haematology and biochemistry", who("DEMO-101", "Ferritin, HbA1c, haemoglobin"));
  table(doc, "Full blood count", [["Haemoglobin", "131", "", "g/L", "120 - 160"], ["White cell count", "6.4", "", "x10^9/L", "4.0 - 11.0"], ["Platelets", "255", "", "x10^9/L", "150 - 400"], ["Haematocrit", "0.40", "", "L/L", "0.36 - 0.46"], ["MCV", "86", "", "fL", "80 - 100"], ...filler(5, "Diff")]);
  table(doc, "Liver and kidney", [["Sodium", "139", "", "mmol/L", "135 - 145"], ["Potassium", "4.2", "", "mmol/L", "3.5 - 5.2"], ["Creatinine", "70", "", "umol/L", "45 - 90"], ["ALT", "24", "", "U/L", "< 35"], ["Bilirubin", "9", "", "umol/L", "< 20"], ...filler(8, "Panel")]);
  table(doc, "Lipids", [["Total cholesterol", "4.6", "", "mmol/L", "< 5.5"], ["HDL cholesterol", "1.4", "", "mmol/L", "> 1.0"], ["Triglycerides", "1.1", "", "mmol/L", "< 2.0"]]);
  table(doc, "Thyroid", [["TSH", "2.1", "", "mIU/L", "0.4 - 4.0"], ["Free T4", "14", "", "pmol/L", "9 - 19"]]);
  table(doc, "Iron studies", [["Ferritin", "12", "Low", "ug/L", "30 - 200"], ["Transferrin saturation", "14", "Low", "%", "15 - 45"]]);
  table(doc, "Glycaemia", [["HbA1c", "48", "High", "mmol/mol", "< 42"], ["Fasting glucose", "5.6", "", "mmol/L", "3.0 - 5.4"]]);
  notes(doc, "Laboratory comments", ["Low ferritin with low saturation: results flagged by the laboratory.", "HbA1c in the range that the laboratory flags for review.", "Results authorised by synthetic pathologist."]);
  finish(doc);
}

// 3. Histology
{
  const doc = start("skin-biopsy.pdf", "Synthetic Histopathology Service", "Histopathology report: skin biopsy", who("DEMO-107", "Skin biopsy, left forearm"));
  notes(doc, "Clinical details", ["Pigmented lesion, left forearm, changed over six months.", "Request: histological diagnosis and margins.", ...Array.from({ length: 4 }, (_, i) => `History line ${i + 1}: no relevant family history recorded.`)]);
  notes(doc, "Macroscopic description", ["Received in formalin: one skin ellipse 14 x 6 x 4 mm.", "A pigmented macule 5 mm across lies centrally.", "The specimen is bisected and submitted in two blocks.", ...Array.from({ length: 6 }, (_, i) => `Block note ${i + 1}: processed routinely.`)]);
  notes(doc, "Microscopic description", ["Sections show an asymmetric melanocytic proliferation.", "Nests vary in size and shape along the dermo-epidermal junction.", "Cytological atypia is present. Mitoses are not seen.", "The lesion extends to the deep and lateral margins.", ...Array.from({ length: 6 }, (_, i) => `Stain note ${i + 1}: immunohistochemistry as required.`)]);
  notes(doc, "Diagnosis", ["Atypical melanocytic proliferation, left forearm.", "Margins involved. Clinical correlation and re-excision advised.", "Reviewed at multidisciplinary meeting: not yet discussed."]);
  notes(doc, "Authorisation", ["Reported by synthetic pathologist, 5 December 2026."]);
  finish(doc);
}

// Long reports below: the few results that matter are buried among many pages of routine content.
const withLine = (lines, prefix, value) => lines.map((l) => (l.startsWith(prefix) ? value : l));

// 4. Annual health check
{
  const patient = withLine(who("DEMO-108", "eGFR, vitamin D, LDL cholesterol, TSH, annual health panel"), "DOB", "DOB: 01 Jan 1968   Sex: Male");
  const doc = start("annual-health-check.pdf", "Synthetic Pathology Laboratory", "Comprehensive annual health panel", patient);
  table(doc, "Specimen details", [
    ["Specimens received", "6 tubes, 1 urine"],
    ["EDTA whole blood", "Received"],
    ["Citrate plasma", "Received"],
    ["Serum gel (x2)", "Received"],
    ["Fluoride oxalate", "Received"],
    ["Midstream urine", "Received"],
    ["Fasting status", "Fasting 12 h"],
    ["Collection time", "07:55"],
    ["Received at lab", "09:40"],
    ["Specimen condition", "Acceptable"],
  ], ["Item", "Detail", "", "", ""]);
  prose(doc, "Clinical notes supplied", [
    "Annual health check. Patient reports feeling well. Known hypertension, treated with an ACE inhibitor since 2021. Ex-smoker, stopped 2015. Father had a myocardial infarction at age 61.",
    "Requesting clinician asks for a comprehensive panel. Fasting sample requested for lipids and glucose.",
  ]);
  table(doc, "Haematology: full blood count", [
    ["Haemoglobin (FBC)", "149", "", "g/L", "130 - 180"],
    ["Red cell count", "4.92", "", "x10^12/L", "4.50 - 6.50"],
    ["Haematocrit", "0.44", "", "L/L", "0.40 - 0.54"],
    ["Mean cell volume", "89", "", "fL", "80 - 100"],
    ["Mean cell haemoglobin", "30.3", "", "pg", "27.0 - 34.0"],
    ["MCHC", "339", "", "g/L", "310 - 360"],
    ["Red cell distribution width", "13.1", "", "%", "11.0 - 15.0"],
    ["White cell count", "6.8", "", "x10^9/L", "4.0 - 11.0"],
    ["Neutrophils", "4.1", "", "x10^9/L", "2.0 - 7.5"],
    ["Lymphocytes", "1.9", "", "x10^9/L", "1.0 - 4.0"],
    ["Monocytes", "0.5", "", "x10^9/L", "0.2 - 1.0"],
    ["Eosinophils", "0.2", "", "x10^9/L", "0.0 - 0.5"],
    ["Basophils", "0.05", "", "x10^9/L", "0.00 - 0.10"],
    ["Neutrophils (%)", "60", "", "%", "40 - 75"],
    ["Lymphocytes (%)", "28", "", "%", "20 - 45"],
    ["Monocytes (%)", "7", "", "%", "2 - 10"],
    ["Eosinophils (%)", "3", "", "%", "1 - 6"],
    ["Basophils (%)", "1", "", "%", "0 - 1"],
    ["Platelet count", "241", "", "x10^9/L", "150 - 400"],
    ["Mean platelet volume", "10.2", "", "fL", "7.5 - 11.5"],
    ["Nucleated red cells", "0", "", "/100 WBC", "0"],
  ]);
  prose(doc, "Blood film comment", [
    "Red cells are normocytic and normochromic. White cells show normal morphology with no left shift and no atypical lymphocytes. Platelets are adequate in number and normal in appearance. No film review by a haematologist was required under the laboratory's review criteria.",
  ]);
  table(doc, "Haematology: inflammatory markers", [
    ["Erythrocyte sedimentation rate", "8", "", "mm/h", "< 20"],
    ["C-reactive protein", "2.1", "", "mg/L", "< 5.0"],
  ]);
  table(doc, "Coagulation", [
    ["Prothrombin time", "11.8", "", "s", "10.0 - 13.5"],
    ["International normalised ratio", "1.0", "", "", "0.8 - 1.2"],
    ["Activated partial thromboplastin", "29", "", "s", "25 - 37"],
    ["Fibrinogen (Clauss)", "3.1", "", "g/L", "1.5 - 4.0"],
  ]);
  prose(doc, "Haematology methods", [
    "Full blood count is measured on an automated haematology analyser using impedance and fluorescence flow cytometry. Five-part differential counts are reported as absolute values and percentages. Samples older than 24 hours at receipt are not suitable for differential counts and are reported with a comment.",
    "The erythrocyte sedimentation rate is measured by an automated modified Westergren method. Results above 100 mm/h are reported as > 100 mm/h. Coagulation tests use citrated plasma, which must be filled to the line on the tube. Under-filled tubes are rejected because the excess anticoagulant prolongs clotting times.",
    "The INR uses the reagent ISI supplied by the manufacturer and the laboratory's geometric mean normal prothrombin time, which is reviewed at every reagent lot change. Patients on warfarin should be interpreted against their target range rather than the reference interval printed above.",
  ]);
  table(doc, "Urine: dipstick chemistry", [
    ["Specific gravity", "1.018", "", "", "1.005 - 1.030"],
    ["pH", "6.0", "", "", "5.0 - 8.0"],
    ["Leucocyte esterase", "Negative", "", "", "Negative"],
    ["Nitrite", "Negative", "", "", "Negative"],
    ["Protein (dipstick)", "Trace", "", "", "Negative"],
    ["Glucose (dipstick)", "Negative", "", "", "Negative"],
    ["Ketones", "Negative", "", "", "Negative"],
    ["Urobilinogen", "Normal", "", "", "Normal"],
    ["Bilirubin (dipstick)", "Negative", "", "", "Negative"],
    ["Blood (dipstick)", "Negative", "", "", "Negative"],
  ]);
  table(doc, "Urine: microscopy", [
    ["White cells (urine)", "< 10", "", "x10^6/L", "< 10"],
    ["Red cells (urine)", "< 10", "", "x10^6/L", "< 10"],
    ["Squamous epithelial cells", "Few", "", "", ""],
    ["Casts", "Hyaline, few", "", "", ""],
    ["Crystals", "None seen", "", "", ""],
    ["Bacteria", "Not seen", "", "", ""],
  ]);
  table(doc, "Urine: albumin", [
    ["Urine albumin", "18", "", "mg/L", ""],
    ["Urine creatinine", "9.2", "", "mmol/L", ""],
    ["Albumin to creatinine ratio", "2.0", "", "mg/mmol", "< 2.5"],
  ]);
  prose(doc, "Urine methods", [
    "Dipstick chemistry is read by an automated reflectance reader. A trace protein result on dipstick is common in concentrated urine and should be interpreted with the albumin to creatinine ratio, which is the preferred test for detecting kidney damage. Microscopy is performed by automated flow imaging with manual review of flagged samples.",
    "The albumin to creatinine ratio is calculated from urine albumin measured by immunoturbidimetry and urine creatinine measured enzymatically. Two of three samples above the reference limit over three months are needed to confirm persistent albuminuria. Exercise, fever and urinary infection can raise the ratio transiently.",
  ]);
  table(doc, "Haematinics", [
    ["Serum iron", "18", "", "umol/L", "10 - 30"],
    ["Transferrin", "2.6", "", "g/L", "2.0 - 3.6"],
    ["Transferrin saturation (%)", "28", "", "%", "15 - 45"],
    ["Serum ferritin", "142", "", "ug/L", "30 - 400"],
    ["Vitamin B12", "312", "", "pmol/L", "150 - 700"],
    ["Active B12 (holotranscobalamin)", "68", "", "pmol/L", "> 35"],
    ["Serum folate", "21", "", "nmol/L", "> 7"],
    ["Red cell folate", "940", "", "nmol/L", "> 360"],
  ]);
  table(doc, "Liver function tests", [
    ["Total bilirubin", "11", "", "umol/L", "< 20"],
    ["Conjugated bilirubin", "3", "", "umol/L", "< 5"],
    ["Alkaline phosphatase", "74", "", "U/L", "30 - 110"],
    ["Gamma GT", "31", "", "U/L", "< 60"],
    ["Alanine aminotransferase", "27", "", "U/L", "< 45"],
    ["Aspartate aminotransferase", "24", "", "U/L", "< 40"],
    ["Lactate dehydrogenase", "182", "", "U/L", "120 - 250"],
    ["Total protein", "71", "", "g/L", "60 - 80"],
    ["Albumin", "42", "", "g/L", "35 - 50"],
    ["Globulins", "29", "", "g/L", "20 - 40"],
  ]);
  table(doc, "Bone and minerals", [
    ["Calcium", "2.36", "", "mmol/L", "2.10 - 2.60"],
    ["Corrected calcium", "2.32", "", "mmol/L", "2.10 - 2.60"],
    ["Phosphate", "1.05", "", "mmol/L", "0.75 - 1.50"],
    ["Magnesium", "0.84", "", "mmol/L", "0.70 - 1.10"],
    ["Urate", "0.38", "", "mmol/L", "0.20 - 0.45"],
    ["Creatine kinase", "132", "", "U/L", "< 220"],
  ]);
  table(doc, "Glycaemia", [
    ["Fasting plasma glucose", "5.3", "", "mmol/L", "3.0 - 5.4"],
    ["Glycated haemoglobin", "38", "", "mmol/mol", "< 42"],
  ]);
  table(doc, "Prostate", [
    ["PSA total", "1.2", "", "ug/L", "< 4.5"],
    ["PSA free", "0.31", "", "ug/L", ""],
    ["Free to total PSA ratio", "26", "", "%", "> 25"],
  ]);
  prose(doc, "Clinical chemistry methods", [
    "Clinical chemistry tests are measured on serum or plasma on an automated chemistry and immunoassay platform. Each analytical run is accepted only when two levels of internal quality control fall inside the limits set by the laboratory. The laboratory takes part in an external quality assurance programme for every analyte reported here.",
    "Haemolysis, icterus and lipaemia indices are measured on every sample. Results affected by an index above the manufacturer's threshold are suppressed and reported with a comment. No interference indices were exceeded for this sample.",
    "Creatinine is measured by an enzymatic method traceable to isotope dilution mass spectrometry. The estimated glomerular filtration rate is calculated from creatinine, age and sex using the race-free CKD-EPI 2021 equation and is reported for adults only. It is not valid in pregnancy, at extremes of muscle mass, in acute kidney injury or in people on dialysis.",
    "Lipids are measured directly except for LDL cholesterol, which is calculated by the Martin-Hopkins method when triglycerides are below 4.5 mmol/L. Non-HDL cholesterol is total cholesterol minus HDL cholesterol. Reference limits for lipids are general population targets; individual treatment targets depend on the patient's absolute cardiovascular risk.",
    "Thyroid stimulating hormone and free thyroxine are measured by chemiluminescent immunoassay. Biotin supplements above 5 mg a day can interfere with some immunoassays; patients should stop biotin for 48 hours before sampling. The laboratory reflexes free T3 when TSH is below the reference interval.",
    "Total 25-hydroxy vitamin D (D2 and D3) is measured by competitive immunoassay standardised to the reference measurement procedure. Values show seasonal variation, with the lowest concentrations at the end of winter.",
    "PSA is measured by a two-site immunoassay calibrated to the WHO reference standard. Results from different methods are not interchangeable; use the same laboratory for serial monitoring. Ejaculation, cycling and recent urinary tract instrumentation can raise PSA for up to 48 hours.",
  ]);
  table(doc, "Male hormones", [
    ["Testosterone (total, 08:00)", "16.2", "", "nmol/L", "8.6 - 29.0"],
    ["Sex hormone binding globulin", "38", "", "nmol/L", "18 - 54"],
    ["Calculated free testosterone", "0.31", "", "nmol/L", "0.20 - 0.62"],
    ["Luteinising hormone", "4.8", "", "IU/L", "1.7 - 8.6"],
    ["Follicle stimulating hormone", "6.1", "", "IU/L", "1.5 - 12.4"],
    ["Prolactin", "212", "", "mIU/L", "86 - 324"],
  ]);
  prose(doc, "Hormone methods", [
    "Testosterone shows diurnal variation and should be measured on a sample taken between 07:00 and 11:00. A single low result should be repeated before diagnosis. Free testosterone is calculated from total testosterone, SHBG and albumin using the Vermeulen equation. Opioids, glucocorticoids and acute illness lower testosterone.",
  ]);
  table(doc, "Serum protein electrophoresis", [
    ["Albumin fraction", "41.5", "", "g/L", "35.0 - 50.0"],
    ["Alpha-1 globulin", "2.6", "", "g/L", "1.0 - 3.0"],
    ["Alpha-2 globulin", "7.4", "", "g/L", "6.0 - 10.0"],
    ["Beta globulin", "8.1", "", "g/L", "6.0 - 12.0"],
    ["Gamma globulin", "11.4", "", "g/L", "7.0 - 16.0"],
    ["Paraprotein", "None detected", "", "", "None"],
  ]);
  prose(doc, "Electrophoresis comment", [
    "Normal electrophoretic pattern. No paraprotein band detected by capillary electrophoresis. Immunofixation was not indicated. Serum free light chains are not part of this panel and can be added within seven days of collection if clinically indicated.",
  ]);
  table(doc, "Infection serology", [
    ["Hepatitis B surface antibody", "148", "", "IU/L", "> 10 immune"],
    ["Hepatitis B core antibody", "Non-reactive", "", "", "Non-reactive"],
    ["Hepatitis C antibody", "Non-reactive", "", "", "Non-reactive"],
    ["HIV 1/2 Ag/Ab", "Non-reactive", "", "", "Non-reactive"],
  ]);
  table(doc, "Sample quality indices", [
    ["Haemolysis index", "8", "", "mg/dL Hb", "< 50"],
    ["Icterus index", "1", "", "", "< 10"],
    ["Lipaemia index", "12", "", "", "< 100"],
    ["Time to centrifugation", "1 h 35 min", "", "", "< 4 h"],
  ]);
  const past = (name, units, ref, vals) => ["14 Dec 2023", "2 Dec 2024", "28 Nov 2025"].map((d, i) => [`${name}, ${d}`, vals[i], "", units, ref]);
  table(doc, "Previous results: haematology and haematinics", [
    ...past("Haemoglobin", "g/L", "130 - 180", ["151", "148", "150"]),
    ...past("White cells", "x10^9/L", "4.0 - 11.0", ["7.1", "6.2", "6.5"]),
    ...past("Platelets", "x10^9/L", "150 - 400", ["228", "236", "250"]),
    ...past("MCV", "fL", "80 - 100", ["88", "89", "88"]),
    ...past("Ferritin (serum)", "ug/L", "30 - 400", ["160", "151", "138"]),
    ...past("B12 (serum)", "pmol/L", "150 - 700", ["340", "298", "325"]),
    ...past("ESR", "mm/h", "< 20", ["6", "9", "7"]),
  ], ["Test and date", "Result", "Flag", "Units", "Reference"]);
  table(doc, "Electrolytes, urea and creatinine", [
    ["Sodium", "140", "", "mmol/L", "135 - 145"],
    ["Potassium", "4.9", "", "mmol/L", "3.5 - 5.2"],
    ["Chloride", "104", "", "mmol/L", "95 - 110"],
    ["Bicarbonate", "24", "", "mmol/L", "22 - 32"],
    ["Anion gap", "17", "", "mmol/L", "7 - 17"],
    ["Urea", "8.1", "", "mmol/L", "2.5 - 8.0"],
    ["Creatinine (enzymatic)", "128", "", "umol/L", "60 - 110"],
    ["eGFR (CKD-EPI 2021)", "54", "Low", "mL/min/1.73m2", "> 60"],
  ]);
  table(doc, "Lipid studies (fasting)", [
    ["Total cholesterol", "6.8", "", "mmol/L", "< 5.5"],
    ["Triglycerides", "1.6", "", "mmol/L", "< 2.0"],
    ["HDL cholesterol", "1.2", "", "mmol/L", "> 1.0"],
    ["LDL cholesterol (calculated)", "4.9", "High", "mmol/L", "< 3.5"],
    ["Non-HDL cholesterol", "5.6", "", "mmol/L", "< 4.0"],
    ["Cholesterol to HDL ratio", "5.7", "", "", "< 4.5"],
  ]);
  table(doc, "Thyroid function", [
    ["Thyroid stimulating hormone", "1.8", "", "mIU/L", "0.4 - 4.0"],
    ["Free thyroxine (FT4)", "15", "", "pmol/L", "9 - 19"],
  ]);
  table(doc, "Vitamin D", [["25-hydroxy vitamin D", "62", "", "nmol/L", "50 - 150"]]);
  prose(doc, "Interpretive comments", [
    "Renal function: the estimated GFR is in the range that the laboratory flags. A single reduced estimate does not establish chronic kidney disease. Repeat creatinine and urine albumin to creatinine ratio within three months to confirm chronicity, and review medicines that affect kidney function, including ACE inhibitors and NSAIDs. Avoid heavy meat intake for 12 hours before the repeat sample.",
    "Lipids: LDL cholesterol is above the general population target. Total and non-HDL cholesterol are also above target. Interpret in the context of an absolute cardiovascular risk assessment. Secondary causes such as hypothyroidism, nephrotic syndrome and cholestasis are not suggested by the other results in this report.",
    "Thyroid function and vitamin D are within reference intervals. Haematology, haematinics, liver function and glycaemia show no abnormality.",
    "These comments are generated from rules agreed by the laboratory and reviewed by a synthetic clinical scientist. They do not replace clinical judgement.",
  ]);
  const bands = ["18 to 39 y", "40 to 49 y", "50 to 59 y", "60 to 69 y", "70 to 79 y", "80 y and over"];
  const intervals = [["Creatinine, male", "umol/L", 60, 110, 3], ["Creatinine, female", "umol/L", 45, 90, 3], ["Urea", "mmol/L", 2.5, 7.5, 0.4], ["Alkaline phosphatase", "U/L", 30, 110, 4], ["Gamma GT, male", "U/L", 5, 55, 2], ["Haemoglobin, male", "g/L", 130, 180, -2], ["Haemoglobin, female", "g/L", 115, 165, -2], ["ESR", "mm/h", 0, 15, 4], ["PSA total", "ug/L", 0, 2.5, 1]];
  table(doc, "Appendix A: age-related reference intervals", intervals.flatMap(([name, units, lo, hi, step]) => bands.map((band, i) => [`${name}, ${band}`, "", "", units, `${Math.round((lo + (step < 0 ? step * i : 0)) * 10) / 10} - ${Math.round((hi + step * i) * 10) / 10}`])), ["Analyte and age band", "", "", "Units", "Interval"]);
  const methods = [["Haemoglobin", "Photometric", "Haem line 1", "1.2"], ["White cell count", "Flow cytometry", "Haem line 1", "2.5"], ["Platelets", "Impedance", "Haem line 1", "3.1"], ["ESR", "Westergren mod.", "ESR unit", "8.0"], ["PT and INR", "Clotting, optical", "Coag line 1", "2.2"], ["APTT", "Clotting, optical", "Coag line 1", "2.8"], ["Fibrinogen", "Clauss", "Coag line 1", "4.0"], ["Sodium", "ISE indirect", "Chem line A", "0.8"], ["Potassium", "ISE indirect", "Chem line A", "1.5"], ["Chloride", "ISE indirect", "Chem line A", "1.0"], ["Bicarbonate", "Enzymatic", "Chem line A", "3.5"], ["Urea", "Urease", "Chem line A", "3.0"], ["Creatinine", "Enzymatic IDMS", "Chem line A", "2.4"], ["eGFR", "Calculated", "LIS", "n/a"], ["Bilirubin", "Diazo", "Chem line A", "3.2"], ["ALP", "IFCC", "Chem line A", "2.9"], ["GGT", "IFCC", "Chem line A", "3.1"], ["ALT", "IFCC no P5P", "Chem line A", "4.2"], ["AST", "IFCC no P5P", "Chem line A", "4.0"], ["Albumin", "BCG", "Chem line A", "2.0"], ["Calcium", "Arsenazo III", "Chem line A", "1.6"], ["Phosphate", "Molybdate", "Chem line A", "2.3"], ["Magnesium", "Xylidyl blue", "Chem line A", "2.7"], ["Cholesterol", "Enzymatic", "Chem line A", "1.9"], ["Triglyceride", "Enzymatic", "Chem line A", "2.6"], ["HDL", "Direct", "Chem line A", "3.0"], ["LDL", "Martin-Hopkins", "LIS", "n/a"], ["Glucose", "Hexokinase", "Chem line A", "1.8"], ["HbA1c", "HPLC", "Glyc unit", "1.9"], ["CRP", "Turbidimetric", "Chem line A", "4.5"], ["Iron", "Ferene", "Chem line A", "2.8"], ["Ferritin", "Immunoassay", "Immuno line", "4.8"], ["B12", "Immunoassay", "Immuno line", "6.5"], ["Folate", "Immunoassay", "Immuno line", "7.2"], ["TSH", "Immunoassay", "Immuno line", "4.1"], ["FT4", "Immunoassay", "Immuno line", "5.0"], ["Vitamin D (25-OH)", "Immunoassay", "Immuno line", "7.8"], ["PSA", "Immunoassay", "Immuno line", "4.4"], ["Urine albumin", "Immunoturbid.", "Chem line A", "5.6"]];
  table(doc, "Appendix B: methods and measurement uncertainty", methods.map(([a, m, i, u]) => [a, m, "", i, `${u}${u === "n/a" ? "" : " %"}`]), ["Analyte", "Method", "", "Analyser", "Uncert."]);
  prose(doc, "Appendix C: sample stability and collection guidance", [
    "Potassium, phosphate and LD rise if whole blood is stored before centrifugation or kept in the fridge. Samples for these tests should reach the laboratory within four hours, or be centrifuged at the collection site. Glucose falls in unseparated blood without fluoride by about 5 to 7 percent an hour.",
    "Lipid studies are preferably collected after a 10 to 12 hour fast when triglycerides were previously raised. Non-fasting samples are otherwise acceptable for cardiovascular risk assessment. Creatinine can rise by up to 30 percent after a cooked meat meal.",
    "Vitamin D, B12 and folate are stable for 48 hours at room temperature. The ESR must be measured within four hours of collection. Coagulation samples must be tested within six hours and must not be refrigerated.",
    "Urine for microscopy should be examined within two hours or refrigerated. Cells and casts degrade in dilute or alkaline urine. A midstream sample reduces contamination by squamous cells.",
  ]);
  prose(doc, "Appendix D: about this report", [
    "Results flagged High or Low are outside the reference interval shown. Results without a flag are within the interval. A result outside the interval is not necessarily abnormal for an individual patient, and a result inside it does not exclude disease.",
    "This report contains results from several laboratory departments. Each section was authorised separately by a synthetic scientist in that department. Additional tests requested on this sample may be issued as a supplementary report.",
    "Contact the synthetic duty biochemist for advice on interpretation. Do not use this demonstration document for patient care. All names, numbers and results in it are synthetic.",
  ]);
  table(doc, "Appendix E: previous results, chemistry", [
    ...past("Creatinine", "umol/L", "60 - 110", ["96", "104", "112"]),
    ...past("eGFR", "mL/min/1.73m2", "> 60", ["78", "73", "68"]),
    ...past("Potassium", "mmol/L", "3.5 - 5.2", ["4.4", "4.6", "4.7"]),
    ...past("Total cholesterol", "mmol/L", "< 5.5", ["5.6", "5.9", "6.1"]),
    ...past("LDL cholesterol", "mmol/L", "< 3.5", ["3.6", "3.8", "3.9"]),
    ...past("HDL cholesterol", "mmol/L", "> 1.0", ["1.3", "1.2", "1.2"]),
    ...past("TSH", "mIU/L", "0.4 - 4.0", ["2.0", "1.7", "1.9"]),
    ...past("Vitamin D", "nmol/L", "50 - 150", ["58", "66", "60"]),
    ...past("HbA1c", "mmol/mol", "< 42", ["36", "37", "38"]),
    ...past("PSA", "ug/L", "< 4.5", ["0.9", "1.0", "1.1"]),
  ], ["Test and date", "Result", "Flag", "Units", "Reference"]);
  notes(doc, "Authorisation", ["Haematology authorised by synthetic scientist, 5 December 2026 11:02.", "Chemistry authorised by synthetic scientist, 5 December 2026 13:47.", "Interpretive comments reviewed by synthetic clinical scientist, 5 December 2026 14:10."]);
  finish(doc);
}

// 5. Microbiology culture and sensitivity
{
  const patient = withLine(who("DEMO-109", "Blood cultures (2 sets), wound swab MCS"), "Collected", "Collected: 5 December 2026   Final report: 10 December 2026");
  const doc = start("wound-culture.pdf", "Synthetic Microbiology Laboratory", "Microbiology: culture and susceptibility", patient);
  prose(doc, "Clinical details", [
    "Cellulitis around a non-healing wound on the left shin, present three weeks. Fever 38.4 C at the clinic. Started oral flucloxacillin 500 mg four times a day on 4 December 2026. Type 2 diabetes. No known drug allergy.",
    "Request: blood cultures before the next antibiotic dose and a swab from the wound base after cleaning.",
  ]);
  table(doc, "Specimens received", [
    ["Lab number BC1", "Blood, aerobic"],
    ["Lab number BC2", "Blood, anaerobic"],
    ["Lab number BC3", "Blood, aerobic"],
    ["Lab number BC4", "Blood, anaerobic"],
    ["Draw sites", "L and R antecub."],
    ["Fill volume, set 1", "9 mL / 8 mL"],
    ["Fill volume, set 2", "10 mL / 9 mL"],
    ["Lab number W1", "Wound swab"],
    ["Swab site", "Left shin"],
    ["Transport medium", "Amies, charcoal"],
    ["Time to lab (swab)", "2 h 10 min"],
    ["Specimen condition", "Acceptable"],
  ], ["Item", "Detail", "", "", ""]);
  table(doc, "Wound swab: Gram stain", [
    ["Polymorphs", "+++", "", "", ""],
    ["Epithelial cells", "+", "", "", ""],
    ["Gram-positive cocci in clusters", "++", "", "", ""],
    ["Gram-negative bacilli", "+", "", "", ""],
    ["Gram-positive bacilli", "Not seen", "", "", ""],
    ["Yeasts", "Not seen", "", "", ""],
  ], ["Finding", "Quantity", "", "", ""]);
  prose(doc, "Wound swab: culture method", [
    "The swab was plated on day 0 onto blood agar, chocolate agar and MacConkey agar incubated in 5 percent CO2 at 35 C, and onto fastidious anaerobe agar with a metronidazole disc incubated anaerobically for 48 hours. A chromogenic MRSA screening plate was added after the Gram stain result.",
    "Plates were read at 18 to 24 hours and again at 48 hours. Colonies were identified by MALDI-TOF mass spectrometry. Semi-quantitative growth is reported as scanty, light, moderate or heavy according to the number of streaked quadrants with growth.",
    "Day 1: heavy growth of golden beta-haemolytic colonies on blood agar, catalase and coagulase positive. Growth also on the chromogenic MRSA plate. Light growth of a lactose non-fermenting oxidase positive Gram-negative bacillus on MacConkey agar. Mixed skin flora in small amounts.",
    "Day 2: anaerobic plate shows no anaerobes beyond those seen aerobically. No beta-haemolytic streptococci isolated. Susceptibility testing set up on both significant isolates by disc diffusion and broth microdilution.",
  ]);
  table(doc, "Wound swab: culture result", [
    ["Wound swab culture, left shin", "S. aureus", "Abnormal", "Heavy growth", ""],
    ["Second isolate", "P. aeruginosa", "", "Light growth", ""],
    ["Mixed skin flora", "Present", "", "Scanty", ""],
    ["Beta-haemolytic streptococci", "Not isolated", "", "", ""],
    ["Anaerobes", "Not isolated", "", "", ""],
  ], ["Specimen or organism", "Result", "Flag", "Quantity", ""]);
  prose(doc, "Blood cultures: method", [
    "Two sets of blood cultures (four bottles) were loaded onto a continuous monitoring blood culture system within one hour of receipt. Bottles are read automatically every ten minutes for five days. A bottle that signals positive has a Gram stain and is subcultured immediately. Bottles with no signal at five days are reported as no growth.",
    "The yield of blood cultures depends on the volume of blood. Each adult bottle should hold 8 to 10 mL. Both sets in this request were adequately filled. Cultures drawn after antibiotics have started have lower sensitivity.",
  ]);
  const bottles = ["Set 1 aerobic", "Set 1 anaerobic", "Set 2 aerobic", "Set 2 anaerobic"];
  table(doc, "Blood cultures: bottle monitoring log", bottles.flatMap((b) => [12, 24, 36, 48, 60, 72, 84, 96, 108, 120].map((h) => [`${b}, ${h} h`, "No signal", "", "Read OK", ""])), ["Bottle and time", "Status", "", "Instrument", ""]);
  table(doc, "Blood cultures: result", [
    ["Blood culture sets 1 and 2", "No growth", "", "5 days", "No growth"],
    ["Contaminants", "None", "", "", ""],
  ], ["Specimen", "Result", "Flag", "Incubated", "Expected"]);
  prose(doc, "Susceptibility testing: method", [
    "Susceptibility is interpreted with EUCAST clinical breakpoints, version current at the date of testing. S means susceptible at the standard dose. I means susceptible with increased exposure, by a higher dose or a different route. R means resistant: there is a high chance of treatment failure even with increased exposure.",
    "For Staphylococcus aureus the cefoxitin disc screen predicts mecA or mecC mediated methicillin resistance. A strain resistant on cefoxitin screen is reported resistant to flucloxacillin and to all beta-lactams except ceftaroline and ceftobiprole, whatever the individual test result.",
    "Clindamycin is tested with an erythromycin disc placed nearby (D-test) to detect inducible resistance. Vancomycin MIC is measured by broth microdilution because disc diffusion does not reliably detect reduced susceptibility. Restricted agents are shown here for the record and are released to the clinician only on discussion with microbiology.",
  ]);
  const heads = ["Antibiotic", "Interpretation", "Flag", "MIC (mg/L)", "Breakpoint"];
  table(doc, "Susceptibility: isolate 1, Staphylococcus aureus", [
    ["Penicillin (benzylpenicillin)", "Resistant", "R", "> 0.125", "S <= 0.125"],
    ["Cefoxitin screen (disc)", "Positive", "", "zone 18 mm", "S >= 22 mm"],
    ["Flucloxacillin (cefoxitin screen)", "Resistant", "MRSA", "inferred", "see method"],
    ["Cefazolin", "Resistant", "R", "inferred", "see method"],
    ["Amoxicillin-clavulanate", "Resistant", "R", "inferred", "see method"],
    ["Ceftaroline", "Susceptible", "", "0.5", "S <= 1"],
    ["Erythromycin", "Resistant", "R", "> 2", "S <= 1"],
    ["Clindamycin", "Susceptible", "", "0.125", "S <= 0.25"],
    ["Inducible clindamycin (D-test)", "Negative", "", "", "Negative"],
    ["Gentamicin", "Susceptible", "", "0.5", "S <= 2"],
    ["Ciprofloxacin", "Resistant", "R", "> 4", "S <= 0.001"],
    ["Levofloxacin", "Resistant", "R", "> 4", "S <= 0.001"],
    ["Trimethoprim-sulfamethoxazole", "Susceptible", "", "<= 0.5", "S <= 2"],
    ["Tetracycline", "Susceptible", "", "0.5", "S <= 1"],
    ["Doxycycline", "Susceptible", "", "0.25", "S <= 1"],
    ["Vancomycin (broth microdilution)", "Susceptible", "", "1", "S <= 2"],
    ["Teicoplanin", "Susceptible", "", "0.5", "S <= 2"],
    ["Linezolid", "Susceptible", "", "2", "S <= 4"],
    ["Daptomycin", "Susceptible", "", "0.5", "S <= 1"],
    ["Rifampicin", "Susceptible", "", "<= 0.06", "S <= 0.06"],
    ["Fusidic acid", "Susceptible", "", "0.5", "S <= 1"],
    ["Mupirocin (high level)", "Susceptible", "", "<= 1", "S <= 1"],
    ["Tigecycline", "Susceptible", "", "0.25", "S <= 0.5"],
    ["Nitrofurantoin", "Not reported", "", "", "urine only"],
  ], heads);
  table(doc, "Susceptibility: isolate 2, Pseudomonas aeruginosa", [
    ["Piperacillin-tazobactam", "Increased exp.", "", "8", "S <= 0.001"],
    ["Ceftazidime", "Increased exp.", "", "4", "S <= 0.001"],
    ["Cefepime", "Increased exp.", "", "4", "S <= 0.001"],
    ["Meropenem", "Susceptible", "", "0.5", "S <= 2"],
    ["Imipenem", "Increased exp.", "", "2", "S <= 0.001"],
    ["Aztreonam", "Increased exp.", "", "8", "S <= 0.001"],
    ["Ciprofloxacin (P. aeruginosa)", "Increased exp.", "", "0.25", "S <= 0.001"],
    ["Levofloxacin (P. aeruginosa)", "Increased exp.", "", "1", "S <= 0.001"],
    ["Tobramycin", "Susceptible", "", "1", "S <= 2"],
    ["Amikacin", "Susceptible", "", "4", "S <= 16"],
    ["Colistin", "Susceptible", "", "1", "S <= 4"],
    ["Ceftolozane-tazobactam", "Susceptible", "", "1", "S <= 4"],
  ], heads);
  prose(doc, "Interpretive comment", [
    "Heavy growth of methicillin-resistant Staphylococcus aureus (MRSA) from the wound, with pus cells on the Gram stain, supports infection rather than colonisation. The isolate is resistant to flucloxacillin, the agent the patient is currently taking. Options for oral therapy based on susceptibility include doxycycline or trimethoprim-sulfamethoxazole; clindamycin is also active. Discuss with the duty microbiologist if the patient is systemically unwell.",
    "Light growth of Pseudomonas aeruginosa in a chronic leg wound is most often colonisation and does not usually need treatment unless there are signs of deep infection. Blood cultures show no growth after five days of incubation.",
  ]);
  prose(doc, "Infection prevention and control notice", [
    "This patient has a new MRSA isolate. The infection prevention and control team has been notified automatically. If the patient is admitted, place them in a single room with contact precautions until decolonisation and screening are complete.",
    "Decolonisation usually involves mupirocin nasal ointment three times a day and a chlorhexidine body wash daily for five days. Screening swabs from nose, groin and any wounds are taken 48 hours after decolonisation ends. Household contacts do not need routine screening.",
    "Clinic staff should use standard precautions, including hand hygiene and an apron and gloves for wound care. Reusable equipment must be cleaned after contact with the patient.",
  ]);
  const anti = [["S. aureus (all)", ["Flucloxacillin 84 %", "Clindamycin 88 %", "Doxycycline 95 %", "Co-trimoxazole 98 %", "Vancomycin 100 %", "Erythromycin 79 %"]], ["MRSA", ["Clindamycin 71 %", "Doxycycline 89 %", "Co-trimoxazole 96 %", "Vancomycin 100 %", "Linezolid 100 %", "Rifampicin 98 %"]], ["P. aeruginosa", ["Pip-tazo 89 %", "Ceftazidime 91 %", "Meropenem 93 %", "Cipro 86 %", "Tobramycin 97 %", "Amikacin 98 %"]], ["E. coli (wound)", ["Amoxicillin 54 %", "Co-amoxiclav 78 %", "Cephalexin 85 %", "Gentamicin 94 %", "Cipro 88 %", "Meropenem 100 %"]], ["Strep. pyogenes", ["Penicillin 100 %", "Cephalexin 100 %", "Clindamycin 93 %", "Erythromycin 91 %", "Doxycycline 85 %", "Vancomycin 100 %"]]];
  table(doc, "Appendix A: local cumulative antibiogram, wound isolates 2025", anti.flatMap(([org, list]) => list.map((x) => { const [drug, pct] = [x.slice(0, x.lastIndexOf(" ", x.length - 3)), x.slice(x.lastIndexOf(" ", x.length - 3) + 1)]; return [`${org}: ${drug}`, pct, "", "isolates", "n > 30"]; })), ["Organism and agent", "Susceptible", "", "Basis", "Sample size"]);
  prose(doc, "Appendix B: specimen collection guidance", [
    "Wound swabs: clean the wound with sterile saline and remove debris before sampling. Rotate the swab over a 1 square centimetre area of viable tissue at the wound base with enough pressure to express fluid. Do not swab pus or dry eschar alone. Tissue or aspirated pus is better than a swab when available.",
    "Blood cultures: take two sets from separate venepuncture sites before antibiotics when possible. Clean the skin with 2 percent chlorhexidine in 70 percent alcohol and let it dry. Fill the aerobic bottle first when using a winged set. Do not take blood from an existing line unless line infection is suspected, and then label the line sample clearly.",
    "Send specimens to the laboratory as soon as possible. Swabs should arrive within 24 hours. Blood culture bottles must not be refrigerated.",
  ]);
  table(doc, "Appendix C: glossary", [
    ["S", "Susceptible"],
    ["I", "Increased exposure"],
    ["R", "Resistant"],
    ["MIC", "Min. inhibitory"],
    ["MRSA", "Methicillin-res."],
    ["MALDI-TOF", "Mass spectrometry"],
    ["EUCAST", "Breakpoint body"],
    ["D-test", "Inducible MLSb"],
    ["Semi-quantitative growth", "Quadrant count"],
  ], ["Term", "Meaning", "", "", ""]);
  prose(doc, "Appendix D: quality and turnaround", [
    "The laboratory takes part in an external quality assessment scheme for bacterial identification and susceptibility testing. Quality control strains are tested with every new batch of discs and media and weekly thereafter. All controls were within range for the runs used in this report.",
    "Preliminary reports were telephoned to the requesting clinic on 6 December 2026 (Gram stain and growth of Staphylococcus aureus) and on 7 December 2026 (MRSA identified). This final report supersedes all previous reports for these specimens.",
  ]);
  notes(doc, "Authorisation", ["Authorised by synthetic clinical microbiologist, 10 December 2026 15:20.", "Telephoned results: see Appendix D."]);
  finish(doc);
}

// 6. Complex histopathology
{
  const doc = start("colon-resection.pdf", "Synthetic Histopathology Service", "Histopathology report: colorectal resection", who("DEMO-110", "Sigmoid colectomy, anastomotic doughnuts, peritoneal nodule"));
  prose(doc, "Clinical details", [
    "Sigmoid adenocarcinoma diagnosed on colonoscopic biopsy in October 2026. Staging CT: no distant metastases, indeterminate 4 mm peritoneal nodule near the sigmoid mesentery. No neoadjuvant treatment. Laparoscopic sigmoid colectomy performed on 5 December 2026.",
    "Request: histological diagnosis, margins, TNM staging and mismatch repair status.",
  ]);
  table(doc, "Specimens received", [
    ["A: Sigmoid colon", "Formalin"],
    ["B: Anastomotic doughnuts", "Formalin"],
    ["C: Peritoneal nodule", "Formalin"],
    ["Received", "5 Dec 2026 16:05"],
    ["Fixation time, A", "38 h"],
    ["Fixation time, B and C", "20 h"],
    ["Cold ischaemia time, A", "35 min"],
  ], ["Specimen", "Detail", "", "", ""]);
  prose(doc, "Macroscopic description: specimen A", [
    "Labelled A, sigmoid colon. An unopened segment of large bowel 236 mm long with attached mesocolon up to 85 mm in depth. The proximal and distal resection margins are stapled. The serosal surface is smooth apart from an area of puckering 22 mm across overlying the tumour, which is inked green. The non-peritonealised mesocolic surface is inked blue.",
    "The specimen was opened along the antimesenteric border. There is an ulcerated tumour with raised rolled edges, 41 x 36 mm, involving 70 percent of the circumference. Its distal edge lies 78 mm from the distal margin and its proximal edge 117 mm from the proximal margin. The tumour is not perforated.",
    "Serial transverse slices show the tumour extending through the muscularis propria into pericolic fat to a maximum depth of 6 mm beyond the muscle. Macroscopically the tumour comes closest to the inked non-peritonealised surface at 2 mm. A firm tan nodule 5 mm across lies in the mesocolic fat 12 mm from the tumour.",
    "The remaining mucosa shows two sessile polyps, 4 mm and 6 mm, located 40 mm and 95 mm proximal to the tumour. The mesocolon was dissected for lymph nodes, and 21 possible nodes were identified, the largest 11 mm. The high tie is marked with a suture and the apical node was submitted separately.",
    "Photographs were taken before and after slicing. The whole tumour was not submitted. Representative sections were taken as listed in the block key below.",
  ]);
  const blocksA = [["A1", "Proximal margin, doughnut"], ["A2", "Distal margin, doughnut"], ["A3", "Tumour, deepest point"], ["A4", "Tumour, deepest point"], ["A5", "Tumour, closest to blue ink"], ["A6", "Tumour, closest to blue ink"], ["A7", "Tumour, green serosal area"], ["A8", "Tumour, green serosal area"], ["A9", "Tumour and adjacent mucosa"], ["A10", "Tumour, luminal surface"], ["A11", "Mesocolic nodule, 5 mm"], ["A12", "Polyp, 4 mm"], ["A13", "Polyp, 6 mm"], ["A14", "Background mucosa"], ["A15", "Apical lymph node"], ...Array.from({ length: 10 }, (_, i) => [`A${16 + i}`, `Lymph nodes, ${i < 5 ? "pericolic" : "intermediate"} (${i % 3 === 0 ? 3 : 2})`])];
  table(doc, "Block key: specimen A", blocksA.map(([b, d]) => [`Block ${b}`, d]), ["Block", "Description", "", "", ""]);
  prose(doc, "Macroscopic description: specimens B and C", [
    "Labelled B, anastomotic doughnuts. Two rings of bowel wall, 22 mm and 24 mm in diameter, each up to 9 mm thick. No abnormality seen. Both submitted whole in blocks B1 (proximal) and B2 (distal).",
    "Labelled C, peritoneal nodule. A single piece of fatty tissue 14 x 9 x 6 mm containing a firm white nodule 4 mm across. Bisected and submitted whole in block C1. Levels requested.",
  ]);
  prose(doc, "Microscopic description: specimen A", [
    "Sections of the tumour show a moderately differentiated adenocarcinoma forming irregular glands lined by columnar cells with pleomorphic, hyperchromatic nuclei. Dirty necrosis is present in gland lumens. There is no significant mucinous component (under 10 percent) and no signet ring cells.",
    "The tumour invades through the muscularis propria into the pericolic fat to a depth of 5 mm beyond the outer border of the muscle (pT3). The peritonealised surface overlying the tumour shows reactive mesothelial changes and fibrosis, but tumour does not reach the serosal surface in any of the sections examined, including levels on blocks A7 and A8.",
    "In blocks A5 and A6 tumour glands lie close to the blue-inked non-peritonealised margin. The closest point is measured microscopically on the slide in block A6. Tumour budding at the invasive front is counted in a 0.785 square millimetre hotspot: 7 buds (intermediate, Bd2).",
    "In block A4 tumour cells lie within a thick-walled vessel in the pericolic fat beyond the muscularis propria, surrounded by a rim of smooth muscle with an elastic lamina confirmed on elastic stain. Small thin-walled channels containing tumour are also seen in the submucosa in block A3. Perineural invasion is not identified.",
    "The mesocolic nodule in block A11 is a tumour deposit: an irregular discrete focus of adenocarcinoma in fat without residual lymph node structure. It is counted as a deposit and not as a lymph node.",
    "The 4 mm polyp (A12) is a hyperplastic polyp. The 6 mm polyp (A13) is a tubular adenoma with low-grade dysplasia, completely excised. The background mucosa (A14) shows no colitis.",
  ]);
  const nodes = Array.from({ length: 21 }, (_, i) => {
    const pos = i === 3 || i === 9;
    return [`Node ${i + 1} (block ${i === 0 ? "A15" : `A${16 + Math.floor((i - 1) / 2)}`})`, pos ? "Metastasis" : "Negative", "", `${[11, 6, 4, 8, 3, 5, 7, 2, 4, 6, 3, 5, 2, 4, 3, 6, 2, 5, 3, 4, 2][i]} mm`, pos ? "ENE absent" : ""];
  });
  table(doc, "Lymph nodes: specimen A", nodes, ["Node", "Result", "", "Size", "Comment"]);
  prose(doc, "Microscopic description: specimens B and C", [
    "B: both doughnuts show full-thickness large bowel wall with normal mucosa. No dysplasia or malignancy.",
    "C: the peritoneal nodule consists of hyalinised fibrous tissue with dystrophic calcification and a few lymphocytes, in keeping with a fibrotic nodule. Three levels examined. No malignancy. Calretinin and pan-cytokeratin show no tumour cells.",
  ]);
  table(doc, "Immunohistochemistry", [
    ["CK20", "Positive", "", "Ks20.8", "Satisfactory"],
    ["CDX2", "Positive", "", "EPR2764Y", "Satisfactory"],
    ["CK7", "Negative", "", "OV-TL 12/30", "Satisfactory"],
    ["SATB2", "Positive", "", "EP281", "Satisfactory"],
    ["MLH1", "Retained", "", "ES05", "Satisfactory"],
    ["PMS2", "Retained", "", "EP51", "Satisfactory"],
    ["MSH2", "Retained", "", "G219-1129", "Satisfactory"],
    ["MSH6", "Retained", "", "EP49", "Satisfactory"],
    ["Mismatch repair protein summary", "pMMR", "", "4 of 4 kept", "Satisfactory"],
    ["Elastic stain (block A4)", "Vein confirmed", "", "EVG", "Satisfactory"],
    ["D2-40 (block A3)", "Positive", "", "D2-40", "Satisfactory"],
    ["Calretinin (block C1)", "Negative", "", "SP65", "Satisfactory"],
    ["Pan-cytokeratin (block C1)", "Negative", "", "AE1/AE3", "Satisfactory"],
  ], ["Antibody", "Result", "", "Clone", "Controls"]);
  prose(doc, "Immunohistochemistry comment", [
    "Tumour cells show nuclear expression of MLH1, PMS2, MSH2 and MSH6 with satisfactory internal controls. This pattern indicates mismatch repair proficiency (pMMR) and makes Lynch syndrome unlikely. No further germline testing is triggered by these results.",
    "D2-40 highlights tumour within lymphatic channels in the submucosa. The elastic stain confirms that the vessel in block A4 is a vein, so this focus represents venous invasion outside the bowel wall.",
  ]);
  notes(doc, "Synoptic report: colorectal cancer resection", [
    "Specimen type: Sigmoid colectomy",
    "Tumour site: Sigmoid colon",
    "Tumour perforation: Not identified",
    "Maximum tumour dimension: 41 mm",
    "Histological type: Adenocarcinoma, not otherwise specified",
    "Differentiation: Moderately differentiated (low grade)",
    "Depth of invasion: Through muscularis propria into pericolic fat (5 mm)",
    "Serosal involvement: Not identified",
    "Proximal margin: Clear, 117 mm",
    "Distal margin: Clear, 78 mm",
    "Circumferential margin: 0.8 mm (tumour within 1 mm, block A6)",
    "Lymphovascular invasion: Present (extramural venous invasion, block A4)",
    "Small vessel invasion: Present (submucosal lymphatics)",
    "Perineural invasion: Not identified",
    "Tumour budding: Intermediate (Bd2, 7 buds)",
    "Tumour deposits: Present, 1",
    "Lymph nodes examined: 21",
    "Lymph nodes involved: 2",
    "Extranodal extension: Not identified",
    "Apical node: Negative",
    "Response to neoadjuvant therapy: Not applicable",
    "Background abnormalities: Tubular adenoma, low grade, completely excised",
    "Mismatch repair status: Proficient (see immunohistochemistry)",
    "Distant metastasis: Not assessed in this specimen (peritoneal nodule C benign)",
    "Pathological stage (TNM 8): pT3 pN1b",
    "Residual tumour: R0 by TNM definition (margin over 0 mm)",
  ]);
  notes(doc, "Diagnosis", [
    "A. Sigmoid colon, colectomy: moderately differentiated adenocarcinoma, pT3 pN1b.",
    "B. Anastomotic doughnuts: no malignancy.",
    "C. Peritoneal nodule: fibrotic nodule, no malignancy.",
  ]);
  prose(doc, "Comment", [
    "The circumferential margin is clear by TNM definition but tumour lies within 1 mm of it, which many guidelines treat as a positive margin for prognosis and multidisciplinary discussion. Extramural venous invasion is an independent adverse prognostic factor.",
    "This case has been listed for the colorectal multidisciplinary team meeting on 12 December 2026.",
  ]);
  prose(doc, "Addendum, 9 December 2026: molecular results", [
    "RAS and BRAF testing was performed on block A3 (tumour cell content about 60 percent) by next-generation sequencing. KRAS: no pathogenic variant detected in exons 2, 3 or 4. NRAS: no pathogenic variant detected. BRAF V600E: not detected.",
    "These results do not change the diagnosis or stage given above. They are relevant to treatment selection if the disease recurs.",
  ]);
  table(doc, "Appendix: staging definitions used", [
    ["pT3", "Into pericolic fat"],
    ["pT4a", "Through serosa"],
    ["pN1a", "1 node"],
    ["pN1b", "2 to 3 nodes"],
    ["pN1c", "Deposits, no nodes"],
    ["pN2a", "4 to 6 nodes"],
    ["pN2b", "7 or more nodes"],
    ["R0", "No tumour at margin"],
    ["R1", "Tumour at margin"],
    ["Bd1 / Bd2 / Bd3", "0-4 / 5-9 / 10+ buds"],
  ], ["Term", "Meaning", "", "", ""]);
  prose(doc, "About this report", [
    "Measurements are taken on fixed tissue and may differ from fresh measurements. Macroscopic distances are confirmed microscopically where they are close to a margin. Synoptic items follow a national minimum dataset for colorectal cancer.",
    "This is a synthetic demonstration report. Names, numbers and findings are invented. Do not use it for patient care.",
  ]);
  notes(doc, "Authorisation", ["Reported by synthetic consultant pathologist, 8 December 2026.", "Addendum authorised by synthetic consultant pathologist, 9 December 2026."]);
  finish(doc);
}
