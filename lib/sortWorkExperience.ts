/** Newest start date first (standard resume order). Empty dates sort last. */
export function sortWorkExperienceByStartDateDesc<
  T extends { startDate: string },
>(items: T[]): T[] {
  return [...items].sort((a, b) => {
    const sa = (a.startDate || "0000-01").trim();
    const sb = (b.startDate || "0000-01").trim();
    return sb.localeCompare(sa);
  });
}
