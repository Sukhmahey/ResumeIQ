const MONTH_NAMES = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

export function formatMonthDate(dateStr: string): string {
  if (!dateStr) return "";
  const match = dateStr.match(/^(\d{4})-(\d{2})$/);
  if (!match) return dateStr;
  const month = parseInt(match[2], 10);
  return `${MONTH_NAMES[month - 1]} ${match[1]}`;
}

export function formatDateRange(
  startDate: string,
  endDate: string | undefined,
  current: boolean,
): string {
  const start = formatMonthDate(startDate);
  if (current) return `${start} — Present`;
  const end = formatMonthDate(endDate ?? "");
  return end ? `${start} — ${end}` : start;
}

/**
 * Builds one line for education headers when degree and field are separate DB fields
 * but the degree text already includes "in {field}" (avoids "B.Tech in CSE in CSE").
 */
export function formatEducationDegreeLine(degree: string, field: string): string {
  const d = degree.trim();
  const f = field.trim();
  if (!f) return d;
  const dL = d.toLowerCase();
  const fL = f.toLowerCase();
  if (dL === fL) return d;
  if (dL.endsWith(fL)) return d;
  if (dL.includes(` in ${fL}`)) return d;
  return `${d} in ${f}`;
}
