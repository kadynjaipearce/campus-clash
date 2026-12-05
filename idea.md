# Idea

## Report handover

Report handovers for medical practices.

Event logs:

- What came in
- What the system did
- Confidence and uncertainty flags
- Who approved it, edited, or denied it

## Humans in the loop

The tagline is the rule: the system never sends a handover on its own authority. Every report is a draft until a person signs off.

- The app drafts, a clinician decides. Nothing leaves the screen without an explicit approve, edit or deny.
- Uncertainty is surfaced, not hidden. Any low-confidence field or discrepancy is flagged in the report.
- Every decision is logged with who made it and when (the event log above), so the draft and the approved version stay distinguishable.

## Where it suits best, in rough order

1. **Medicines at transitions.** Medication discrepancies are especially common at hospital admission and discharge. This is a comparison task (what the chart says versus what the next provider has), which software does well and tired humans do badly.
2. **Hospital to aged care or home.** Hospital presentations peak at entry to aged care and in the first weeks after discharge, with risk highest where medication lists change and communication lags. This connects to the aged-care workforce from the ABS figures.
3. **Pending results and follow-up.** The RACGP lists delayed follow-up of significant test results, unnecessary repeat investigations and medication errors among the risks of poor handover in general practice. A tool can keep an explicit list of open loops and who owns each one.
4. **Shift change.** The most useful output is a "what changed since last shift" diff rather than a full summary, since part-time and casual-heavy teams see different slices of each patient.
5. **ED to ward.** This is a high-volume transfer, and AI summaries are being tested here.

## What the app does

1. **Insert a patient record.** Paste or upload the incoming record (discharge summary, referral, medication chart). The app stores it against the patient, keeping the original text as the source of truth.
2. **Parse the record into a structured report.** Extract the fields a handover needs (medications, diagnoses, pending results, follow-up, allergies) into a draft report. Store the raw input alongside the parsed draft so any field can be traced back to the source text.
3. **Flag the uncertain parts.** Mark low-confidence extractions and list discrepancies against the existing chart (for example, a medicine on the new list but not the old one). A person resolves each flag.
4. **Human review.** The clinician reads the draft, then approves, edits or denies it. The approved version becomes the handover report.
5. **Log every event.** Record what came in, what the system did, the confidence and uncertainty flags, and who approved, edited or denied it, with timestamps.

Out of scope for the prototype: sending the report onward, long-term storage obligations, and real clinical decision support.
