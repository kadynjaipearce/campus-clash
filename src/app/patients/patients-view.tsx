"use client";

import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { patients } from "@/app/patient-fixtures";

const filters = ["Pending", "All patients"] as const;

export function PatientsView() {
  const [filter, setFilter] = useState<(typeof filters)[number]>("Pending");
  const visible = patients
    .filter((patient) => filter === "All patients" || patient.pending)
    .toSorted((a, b) => Number(b.pending) - Number(a.pending));

  return (
    <div className="grid min-w-0 gap-6">
      <div>
        <p className="font-mono text-xs font-semibold tracking-widest text-muted-foreground uppercase">Practice workspace</p>
        <h2 id="patients-title" className="mt-1 text-3xl font-bold tracking-tight sm:text-4xl">Patients</h2>
        <p className="mt-2 text-sm text-muted-foreground">Patients with reports waiting to be checked are listed first.</p>
      </div>

      <fieldset aria-label="Patient filter" className="flex flex-wrap gap-2">
        {filters.map((item) => (
          <Button
            key={item}
            type="button"
            className="min-h-11"
            variant={filter === item ? "default" : "outline"}
            aria-pressed={filter === item}
            onClick={() => setFilter(item)}
          >
            {item}
          </Button>
        ))}
      </fieldset>

      <Card className="min-w-0">
        <CardHeader>
          <h3 className="text-base font-semibold">{filter === "Pending" ? "Pending report checks" : "All patients"}</h3>
          <p className="text-sm text-muted-foreground">
            {visible.length} {visible.length === 1 ? "patient" : "patients"} shown.
          </p>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Patient</TableHead>
                <TableHead>Requested</TableHead>
                <TableHead>Open tests</TableHead>
                <TableHead>Reports to check</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {visible.map((patient) => (
                <TableRow key={patient.id}>
                  <TableCell>
                    <p className="font-medium">{patient.name}</p>
                    <p className="font-mono text-xs text-muted-foreground">{patient.id} · {patient.sex}, {patient.age}</p>
                  </TableCell>
                  <TableCell>{patient.requested}</TableCell>
                  <TableCell className="text-muted-foreground">
                    {patient.openTests.length ? patient.openTests.join(", ") : "None"}
                  </TableCell>
                  <TableCell>
                    {patient.pending ? (
                      <Badge variant="outline">Check reports</Badge>
                    ) : (
                      <span className="text-muted-foreground">Up to date</span>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
