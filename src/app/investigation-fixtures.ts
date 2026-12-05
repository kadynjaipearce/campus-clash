export const categories = ["Pathology", "Imaging", "Diagnostics"] as const;

export type Investigation = {
  id: string;
  patient: string;
  category: (typeof categories)[number];
  title: string;
  exact: readonly string[];
  missing: readonly string[];
  candidate?: { requested: string; reported: string };
};

export const investigations = [
  { id: "DEMO-101", patient: "P-01", category: "Pathology", title: "Blood tests", exact: ["Ferritin"], missing: ["HbA1c"], candidate: { requested: "Full blood count", reported: "Complete blood count" } },
  { id: "DEMO-102", patient: "P-02", category: "Imaging", title: "Chest X-ray", exact: [], missing: [], candidate: { requested: "Chest X-ray", reported: "Chest radiograph" } },
  { id: "DEMO-103", patient: "P-03", category: "Imaging", title: "Abdominal ultrasound", exact: [], missing: ["Abdominal ultrasound"] },
  { id: "DEMO-104", patient: "P-04", category: "Diagnostics", title: "12-lead ECG", exact: [], missing: [], candidate: { requested: "12-lead ECG", reported: "12-lead electrocardiogram" } },
  { id: "DEMO-105", patient: "P-05", category: "Diagnostics", title: "Spirometry", exact: ["Spirometry"], missing: [] },
] satisfies Investigation[] as readonly Investigation[];
