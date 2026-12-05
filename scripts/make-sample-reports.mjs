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

function table(doc, name, rows) {
  if (doc.y > 700) doc.addPage();
  doc.font("Helvetica-Bold").fontSize(10.5).fillColor(ink).text(name.toUpperCase(), 48, doc.y + 6);
  doc.moveTo(48, doc.y + 2).lineTo(547, doc.y + 2).lineWidth(0.5).stroke();
  doc.moveDown(0.5);
  doc.font("Helvetica-Bold").fontSize(8).fillColor("#555");
  const head = doc.y;
  ["Test", "Result", "Flag", "Units", "Reference"].forEach((h, i) => doc.text(h, cols[i], head, { lineBreak: false }));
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
    doc.text(line, 48, doc.y, { lineBreak: false });
    doc.y += 14;
  }
  doc.moveDown(0.6);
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
