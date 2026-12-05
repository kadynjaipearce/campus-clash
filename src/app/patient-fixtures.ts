export type Patient = {
  id: string;
  name: string;
  age: number;
  sex: "Female" | "Male";
  requested: string;
  openTests: readonly string[];
  pending: boolean;
};

export const patients = [
  { id: "P-01", name: "Aisha Rahman", age: 34, sex: "Female", requested: "Blood tests", openTests: ["Full blood count", "HbA1c"], pending: true },
  { id: "P-02", name: "Marcus Bell", age: 51, sex: "Male", requested: "Chest X-ray", openTests: [], pending: true },
  { id: "P-03", name: "Ines Okafor", age: 45, sex: "Female", requested: "Abdominal ultrasound", openTests: ["Abdominal ultrasound"], pending: false },
  { id: "P-04", name: "Tomas Lindqvist", age: 62, sex: "Male", requested: "12-lead ECG", openTests: [], pending: true },
  { id: "P-05", name: "Grace Whitfield", age: 28, sex: "Female", requested: "Spirometry", openTests: [], pending: false },
] satisfies readonly Patient[];
