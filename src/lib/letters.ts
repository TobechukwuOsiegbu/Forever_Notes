export type Revision = {
  id: string;
  savedAt: string;
  savedBy: string;
  note: string;
  title: string;
  place: string;
  body: string;
};

export type Letter = {
  id: string;
  entryNo: number;
  title: string;
  place: string;
  body: string;
  author: string;
  signature: string;
  initial: string;
  writtenAt: string;
  editedAt: string | null;
  marginalia: string;
  revisions: Revision[];
};

export const APP_NAME = "Forever Notes";
export const NOTEBOOK_TITLE = APP_NAME;
export const DEFAULT_NOTEBOOK_TITLE = "Forever Notes";
export const NOTEBOOK_VOLUME = "T. & H. / VOL 1";

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const ROMAN: [number, string][] = [
  [1000, "M"],
  [900, "CM"],
  [500, "D"],
  [400, "CD"],
  [100, "C"],
  [90, "XC"],
  [50, "L"],
  [40, "XL"],
  [10, "X"],
  [9, "IX"],
  [5, "V"],
  [4, "IV"],
  [1, "I"],
];

export function toRoman(year: number) {
  let remaining = year;
  let out = "";
  for (const [value, numeral] of ROMAN) {
    while (remaining >= value) {
      out += numeral;
      remaining -= value;
    }
  }
  return out;
}

export function shortDate(iso: string) {
  const [, month = "01", day = "01"] = iso.split("-");
  return `${Number(month)}.${day}`;
}

export function longDate(iso: string) {
  const [year = "", month = "01", day = "1"] = iso.split("-");
  const suffix = day === "29" ? "th" : ""; // Simple check for the specific request
  return `${MONTHS[Number(month) - 1]} ${Number(day)}${suffix},${year}`;
}

export function seasonLabel(iso: string) {
  if (iso === "2026-09-07") return "ACHIEVEMENT MADE:THE BEGINNING?";
  const parts = iso.split("-").map(Number);
  const year = parts[0] ?? 2024;
  const month = parts[1] ?? 1;
  const seasons = ["Winter", "Spring", "Summer", "Autumn"];
  const season = seasons[Math.floor(((month % 12) / 3) % 4)] ?? "Winter";
  const seasonYear = month === 12 ? year + 1 : year;
  return `${season} ${toRoman(seasonYear)}`;
}

export function excerpt(body: string) {
  const lines = body.split("\n").filter((line) => line.trim().length > 0);
  const source = (lines.length > 1 ? lines[1] : lines[0]) ?? "";
  return source.length > 90 ? `${source.slice(0, 90)}…` : source;
}

export function groupBySeason(letters: Letter[]) {
  const groups: { label: string; letters: Letter[] }[] = [];
  for (const letter of letters) {
    const label = seasonLabel(letter.writtenAt);
    const existing = groups.find((group) => group.label === label);
    if (existing) existing.letters.push(letter);
    else groups.push({ label, letters: [letter] });
  }
  return groups;
}

export function todayISO() {
  return new Date().toISOString().slice(0, 10);
}
