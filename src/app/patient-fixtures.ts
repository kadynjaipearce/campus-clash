export type Patient = {
  id: string;
  name: string;
  age: number;
  sex: "Female" | "Male";
  reportIds: readonly string[];
};

// Synthetic patients, each linked to the synthetic reports in report-fixtures.ts.
export const patients = [
  { id: "P-01", name: "Aisha Rahman", age: 34, sex: "Female", reportIds: ["sti"] },
  { id: "P-02", name: "Marcus Bell", age: 51, sex: "Male", reportIds: ["annual"] },
  { id: "P-03", name: "Ines Okafor", age: 45, sex: "Female", reportIds: ["blood"] },
  { id: "P-04", name: "Tomas Lindqvist", age: 62, sex: "Male", reportIds: ["colon"] },
  { id: "P-05", name: "Grace Whitfield", age: 28, sex: "Female", reportIds: ["skin"] },
  { id: "P-06", name: "Ruth Adeyemi", age: 67, sex: "Female", reportIds: ["wound"] },
  { id: "P-07", name: "Daniel Cho", age: 39, sex: "Male", reportIds: [] },
] satisfies readonly Patient[] as readonly Patient[];

export const patientFor = (reportId: string) => patients.find((p) => p.reportIds.includes(reportId));
