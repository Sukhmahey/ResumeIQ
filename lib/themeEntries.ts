export const multiEntryProfileFields = [
  "skills",
  "workExperience",
  "education",
  "projects",
  "certifications",
] as const;

export type MultiEntryProfileField = (typeof multiEntryProfileFields)[number];

export type ThemeBlockEntrySelections = Record<
  string,
  Partial<Record<MultiEntryProfileField, string[]>>
>;

export interface ProfileEntryCollections {
  skills?: readonly unknown[];
  workExperience?: readonly unknown[];
  education?: readonly unknown[];
  projects?: readonly unknown[];
  certifications?: readonly unknown[];
}

export interface SelectableProfileEntry {
  id: string;
  label: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

export function isMultiEntryProfileField(
  key: string,
): key is MultiEntryProfileField {
  return multiEntryProfileFields.some((field) => field === key);
}

export function normalizeThemeBlockEntrySelections(
  value: unknown,
): ThemeBlockEntrySelections {
  if (!isRecord(value)) return {};

  const selections: ThemeBlockEntrySelections = {};
  for (const [blockId, blockValue] of Object.entries(value)) {
    if (!isRecord(blockValue)) continue;

    const blockSelections: Partial<
      Record<MultiEntryProfileField, string[]>
    > = {};
    for (const field of multiEntryProfileFields) {
      const fieldValue = blockValue[field];
      if (Array.isArray(fieldValue)) {
        blockSelections[field] = fieldValue.filter(
          (id): id is string => typeof id === "string",
        );
      }
    }
    if (Object.keys(blockSelections).length > 0) {
      selections[blockId] = blockSelections;
    }
  }
  return selections;
}

export function getSelectableProfileEntries(
  profile: ProfileEntryCollections | null,
  field: MultiEntryProfileField,
): SelectableProfileEntry[] {
  const entries = profile?.[field];
  if (!Array.isArray(entries)) return [];

  return entries.map((entry, index) => {
    if (field === "skills") {
      const value = String(entry);
      return { id: `skill:${value}`, label: value };
    }

    const record = isRecord(entry) ? entry : {};
    const id =
      typeof record.id === "string" ? record.id : `entry:${field}:${index}`;
    const parts: string[] = [];

    switch (field) {
      case "workExperience":
        parts.push(
          ...[record.role, record.company, record.startDate, record.endDate]
            .filter((value): value is string => typeof value === "string" && value.trim().length > 0),
        );
        if (record.current === true && !record.endDate) parts.push("Present");
        break;
      case "education":
        parts.push(
          ...[
            record.degree,
            record.field,
            record.institution,
            record.graduationYear,
          ].filter((value): value is string => typeof value === "string" && value.trim().length > 0),
        );
        break;
      case "projects":
        parts.push(
          ...[record.name, record.description]
            .filter((value): value is string => typeof value === "string" && value.trim().length > 0),
        );
        break;
      case "certifications":
        parts.push(
          ...[record.name, record.issuer, record.year]
            .filter((value): value is string => typeof value === "string" && value.trim().length > 0),
        );
        break;
    }

    return {
      id,
      label: parts.join(" · ") || `Entry ${index + 1}`,
    };
  });
}

export function getSelectedProfileEntries<T>(
  entries: readonly T[] | undefined,
  field: MultiEntryProfileField,
  selectedIds?: readonly string[],
): T[] {
  if (!entries) return [];
  if (!selectedIds) return [...entries];

  const selected = new Set(selectedIds);
  return entries.filter((entry, index) => {
    const id =
      field === "skills"
        ? `skill:${String(entry)}`
        : isRecord(entry) && typeof entry.id === "string"
          ? entry.id
          : `entry:${field}:${index}`;
    return selected.has(id);
  });
}
