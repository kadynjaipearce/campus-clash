export type SortKey = "Patient" | "Urgency" | "Collected" | "Status";
export type Direction = "asc" | "desc";

const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const ranks = { Critical: 4, High: 3, Medium: 2, Low: 1, Done: 0 };

// "5 Dec 2026" to a comparable number.
export const dateValue = (value: string) => {
  const [day, month, year] = value.split(" ");
  return Date.UTC(Number(year), months.indexOf(month), Number(day));
};

export const sortValue = (key: SortKey, row: { name: string; level: keyof typeof ranks; collected: string; signed: boolean }): string | number =>
  key === "Patient" ? row.name
  : key === "Urgency" ? ranks[row.level]
  : key === "Collected" ? dateValue(row.collected)
  : Number(row.signed);
