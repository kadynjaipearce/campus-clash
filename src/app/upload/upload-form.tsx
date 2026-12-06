"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { ScanLine } from "lucide-react";
import { toast } from "sonner";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { readRows } from "@/lib/lab-rows";
import { addUpload } from "../uploads";
import { scanUpload } from "./actions";
import { buildReport, titleOf } from "./build-report";

export function UploadForm() {
  const router = useRouter();
  const [notes, setNotes] = useState("");
  const [file, setFile] = useState<File>();
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const busy = Boolean(status);
  const ready = Boolean(notes.trim() && file);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!file || busy) return;
    setError("");
    setStatus("Reading the PDF…");
    try {
      // The PDF is read here in the browser; only the result rows go to the server.
      const pdfjs = await import("pdfjs-dist");
      pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url).toString();
      const pdf = await pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise;
      const pages: string[][] = [];
      for (let i = 1; i <= pdf.numPages; i++) {
        const text = await (await pdf.getPage(i)).getTextContent();
        pages.push(text.items.flatMap((it) => ("str" in it && it.str.trim() ? [it.str.trim()] : [])));
      }
      const rows = readRows(pages);
      if (!rows.length) {
        setError("No results table found in this PDF. RedReports reads number tables such as blood tests, not written reports like a biopsy.");
        return;
      }
      setStatus(`Claude is checking ${rows.length} results from ${pdf.numPages} pages against your note…`);
      const scan = await scanUpload({ notes, rows });
      if (!scan.ok) {
        setError(scan.error);
        return;
      }
      const id = `upload-${Date.now()}`;
      const collected = new Date().toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
      const { report, checks } = buildReport(id, URL.createObjectURL(file), titleOf(file.name), notes, scan.findings, scan.added, collected);
      // The first line names the patient; the rest reads as the note in the review.
      addUpload(report, checks, notes.trim().split("\n").slice(1).join(" ").trim());
      toast.success(`${report.title} scanned: ${report.urgency}.`);
      router.push(`/review?report=${id}`);
    } catch (err) {
      console.error("upload: could not read the PDF", err);
      setError("Could not read that file. Check it is a PDF lab report.");
    } finally {
      setStatus("");
    }
  }

  return (
    <Card className="mx-auto w-full max-w-2xl">
      <CardContent>
        <form onSubmit={submit} className="grid gap-5" aria-label="Upload a lab report">
          <div>
            <h1 className="text-xl font-semibold tracking-tight">Upload a lab report</h1>
            <p className="mt-1 text-sm text-muted-foreground">Add your notes and the PDF from the lab. RedReports reads every result, checks it against your notes, and opens it for review.</p>
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="notes">Your notes</Label>
            <Textarea
              id="notes" rows={7} value={notes} disabled={busy} required onChange={(e) => setNotes(e.target.value)}
              placeholder={"Ines Okafor, 34, female\nTired for three months, family history of type 2 diabetes.\nLast visit: ferritin 25 and low, started oral iron, recheck in three months.\nIron improving on tablets. Recheck ferritin and HbA1c."}
            />
            <p className="text-xs text-muted-foreground">Start with the patient&apos;s name. Then anything you know: why you ordered the tests, the last visit, your note from the consult.</p>
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="pdf">Lab report PDF</Label>
            <Input id="pdf" type="file" accept="application/pdf,.pdf" disabled={busy} required className="h-11 py-2" onChange={(e) => { setFile(e.target.files?.[0]); setError(""); }} />
          </div>
          {error ? <p role="alert" className="rounded-lg bg-[color-mix(in_oklab,var(--brand)_8%,transparent)] px-3 py-2 text-sm text-[var(--primary)]">{error}</p> : null}
          <div className="grid gap-2">
            <button type="submit" disabled={!ready || busy} className={buttonVariants({ className: "h-12 gap-2 text-base" })}>
              <ScanLine className="size-5" />{busy ? "Scanning…" : "Scan and open report"}
            </button>
            <p aria-live="polite" className="min-h-5 text-center text-sm text-muted-foreground">{status}</p>
          </div>
          <p className="text-xs text-muted-foreground">Synthetic data only. The PDF stays in this browser tab; only the result rows and your text are sent for the AI scan.</p>
        </form>
      </CardContent>
    </Card>
  );
}
