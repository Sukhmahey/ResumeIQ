"use client";

import { useEffect, useState } from "react";
import {
  getSelectedProfileEntries,
  getSelectableProfileEntries,
  isMultiEntryProfileField,
  normalizeThemeBlockEntrySelections,
  type MultiEntryProfileField,
  type ThemeBlockEntrySelections,
} from "@/lib/themeEntries";

interface ProfileOption {
  key: string;
  label: string;
  type: "text" | "link" | "list";
}

interface ThemeBlock {
  id: string;
  name: string;
  kind: string;
  layout: "stack" | "columns";
  options: ProfileOption[];
}

interface Theme {
  id: string;
  name: string;
  accentColor: string;
  typography: string;
  blockIds: string[];
  blockEntryIds: ThemeBlockEntrySelections;
}

interface ProfileData {
  fullName?: string;
  email?: string;
  phone?: string;
  city?: string;
  province?: string;
  country?: string;
  linkedin?: string;
  github?: string;
  portfolio?: string;
  summary?: string;
  skills?: string[];
  workExperience?: Array<Record<string, unknown>>;
  education?: Array<Record<string, unknown>>;
  projects?: Array<Record<string, unknown>>;
  certifications?: Array<Record<string, unknown>>;
}

const profileOptions: ProfileOption[] = [
  { key: "fullName", label: "Full name", type: "text" },
  { key: "email", label: "Email", type: "link" },
  { key: "phone", label: "Phone", type: "text" },
  { key: "city", label: "City", type: "text" },
  { key: "province", label: "Province", type: "text" },
  { key: "country", label: "Country", type: "text" },
  { key: "linkedin", label: "LinkedIn", type: "link" },
  { key: "github", label: "GitHub", type: "link" },
  { key: "portfolio", label: "Portfolio", type: "link" },
  { key: "summary", label: "Professional summary", type: "text" },
  { key: "skills", label: "Skills", type: "list" },
  { key: "workExperience", label: "Work experience", type: "list" },
  { key: "education", label: "Education", type: "list" },
  { key: "projects", label: "Projects", type: "list" },
  { key: "certifications", label: "Certifications", type: "list" },
];

const blockKinds = [
  { value: "header", label: "Header", description: "Name and contact details" },
  { value: "summary", label: "Summary", description: "Professional overview" },
  { value: "experience", label: "Experience", description: "Work history" },
  {
    value: "education",
    label: "Education",
    description: "Academic background",
  },
  { value: "skills", label: "Skills", description: "Competency list" },
  { value: "projects", label: "Projects", description: "Portfolio highlights" },
  {
    value: "certifications",
    label: "Certifications",
    description: "Credentials",
  },
  {
    value: "custom",
    label: "Custom",
    description: "Choose any profile fields",
  },
];

function normalizeName(name: string) {
  return name.trim().toLowerCase();
}

function optionValue(
  profile: ProfileData | null,
  option: ProfileOption,
  selectedIds?: readonly string[],
): string[] {
  if (!profile) return [];
  const rawValue = profile[option.key as keyof ProfileData];
  const value =
    Array.isArray(rawValue) &&
    isMultiEntryProfileField(option.key) &&
    selectedIds
      ? getSelectedProfileEntries<unknown>(
          rawValue,
          option.key,
          selectedIds,
        )
      : rawValue;

  if (Array.isArray(value)) {
    if (option.key === "skills") return value.map((item) => String(item));
    return value
      .map((item) => {
        if (!item || typeof item !== "object") return "";
        const record = item as Record<string, unknown>;
        if (option.key === "workExperience") {
          return [
            record.role,
            record.company,
            record.city,
            record.country,
            record.startDate,
            record.endDate || (record.current ? "Present" : ""),
          ]
            .filter(Boolean)
            .join(" · ");
        }
        if (option.key === "education") {
          return [
            record.degree,
            record.field,
            record.institution,
            record.graduationYear,
          ]
            .filter(Boolean)
            .join(" · ");
        }
        if (option.key === "projects") {
          return [record.name, record.description, record.url]
            .filter(Boolean)
            .join(" · ");
        }
        if (option.key === "certifications") {
          return [record.name, record.issuer, record.year]
            .filter(Boolean)
            .join(" · ");
        }
        return Object.values(record)
          .filter((entry) => typeof entry !== "object")
          .join(" · ");
      })
      .filter(Boolean);
  }

  return typeof value === "string" && value.trim() ? [value] : [];
}

export default function ThemeBuilderPage() {
  const [activeTab, setActiveTab] = useState<"themes" | "blocks">("themes");
  const [loading, setLoading] = useState(true);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [blockSaveMessage, setBlockSaveMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [isBlockModalOpen, setIsBlockModalOpen] = useState(false);
  const [isThemeModalOpen, setIsThemeModalOpen] = useState(false);
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [blocks, setBlocks] = useState<ThemeBlock[]>([]);
  const [themes, setThemes] = useState<Theme[]>([]);
  const [selectedBlockId, setSelectedBlockId] = useState<string | null>(null);
  const [selectedThemeId, setSelectedThemeId] = useState<string | null>(null);
  const [draftBlock, setDraftBlock] = useState<Omit<ThemeBlock, "id">>({
    name: "",
    kind: "header",
    layout: "stack",
    options: [],
  });
  const [draftTheme, setDraftTheme] = useState<Omit<Theme, "id">>({
    name: "",
    accentColor: "#4f46e5",
    typography: "Modern Sans",
    blockIds: [],
    blockEntryIds: {},
  });
  const hasDuplicateBlockName =
    !!draftBlock.name.trim() &&
    blocks.some(
      (block) =>
        block.id !== selectedBlockId &&
        normalizeName(block.name) === normalizeName(draftBlock.name),
    );
  const hasDuplicateThemeName =
    !!draftTheme.name.trim() &&
    themes.some(
      (theme) =>
        theme.id !== selectedThemeId &&
        normalizeName(theme.name) === normalizeName(draftTheme.name),
    );

  const load = async (restoreSelection = false) => {
    setLoading(true);
    try {
      const res = await fetch("/api/theme-builder");
      if (!res.ok) throw new Error("Unable to load theme builder");
      const data = await res.json();
      const loadedBlocks: ThemeBlock[] = (data.themeBlocks || []).map(
        (block: ThemeBlock) => ({
          ...block,
          options: Array.isArray(block.options) ? block.options : [],
        }),
      );
      const loadedThemes: Theme[] = (data.themes || []).map((theme: Theme) => ({
        ...theme,
        blockIds: Array.isArray(theme.blockIds) ? theme.blockIds : [],
        blockEntryIds: normalizeThemeBlockEntrySelections(
          theme.blockEntryIds,
        ),
      }));
      setProfile(data.profile);
      setBlocks(loadedBlocks);
      setThemes(loadedThemes);

      if (restoreSelection) {
        let savedSelection: Record<string, unknown> = {};
        try {
          const serialized = window.localStorage.getItem(
            "resumeiq.theme-builder.selection",
          );
          if (serialized) {
            const parsed: unknown = JSON.parse(serialized);
            if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
              savedSelection = parsed as Record<string, unknown>;
            }
          }
        } catch (error) {
          console.error("Unable to restore theme builder selection", error);
        }

        if (
          savedSelection.activeTab === "themes" ||
          savedSelection.activeTab === "blocks"
        ) {
          setActiveTab(savedSelection.activeTab);
        }

        const savedTheme =
          typeof savedSelection.selectedThemeId === "string"
            ? loadedThemes.find(
                (theme) => theme.id === savedSelection.selectedThemeId,
              )
            : undefined;
        setSelectedThemeId(savedTheme?.id ?? null);
        setDraftTheme(
          savedTheme
            ? {
                name: savedTheme.name,
                accentColor: savedTheme.accentColor,
                typography: savedTheme.typography,
                blockIds: savedTheme.blockIds,
                blockEntryIds: savedTheme.blockEntryIds,
              }
            : {
                name: "",
                accentColor: "#4f46e5",
                typography: "Modern Sans",
                blockIds: [],
                blockEntryIds: {},
              },
        );

        const savedBlock =
          typeof savedSelection.selectedBlockId === "string"
            ? loadedBlocks.find(
                (block) => block.id === savedSelection.selectedBlockId,
              )
            : undefined;
        setSelectedBlockId(savedBlock?.id ?? null);
        setDraftBlock(
          savedBlock
            ? {
                name: savedBlock.name,
                kind: savedBlock.kind,
                layout: savedBlock.layout,
                options: savedBlock.options,
              }
            : { name: "", kind: "header", layout: "stack", options: [] },
        );
      }
      setHasLoaded(true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load(true);
  }, []);

  useEffect(() => {
    if (!isBlockModalOpen && !isThemeModalOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !saving) {
        setIsBlockModalOpen(false);
        setIsThemeModalOpen(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isBlockModalOpen, isThemeModalOpen, saving]);

  useEffect(() => {
    if (!hasLoaded || loading) return;

    try {
      window.localStorage.setItem(
        "resumeiq.theme-builder.selection",
        JSON.stringify({
          activeTab,
          selectedThemeId,
          selectedBlockId,
        }),
      );
    } catch (error) {
      console.error("Unable to save theme builder selection", error);
    }
  }, [activeTab, hasLoaded, loading, selectedBlockId, selectedThemeId]);

  const createBlock = () => {
    setSelectedBlockId(null);
    setDraftBlock({ name: "", kind: "header", layout: "stack", options: [] });
    setBlockSaveMessage(null);
    setIsBlockModalOpen(true);
  };

  const selectBlock = (block: ThemeBlock) => {
    setSelectedBlockId(block.id);
    setDraftBlock({
      name: block.name,
      kind: block.kind,
      layout: block.layout,
      options: block.options,
    });
    setBlockSaveMessage(null);
    setIsBlockModalOpen(true);
  };

  const saveBlock = async () => {
    if (!draftBlock.name.trim() || hasDuplicateBlockName) return;
    setSaving(true);
    setBlockSaveMessage(null);
    try {
      const res = await fetch("/api/theme-builder", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "block",
          id: selectedBlockId,
          ...draftBlock,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Unable to save block");
      if (typeof data.id !== "string") {
        throw new Error("Unable to save block.");
      }
      await load();
      setSelectedBlockId(data.id);
      setDraftBlock({
        name: data.name,
        kind: data.kind,
        layout: data.layout,
        options: Array.isArray(data.options) ? data.options : [],
      });
      setBlockSaveMessage({
        type: "success",
        text: "Block saved successfully.",
      });
      setIsBlockModalOpen(false);
    } catch (error) {
      setBlockSaveMessage({
        type: "error",
        text: error instanceof Error ? error.message : "Unable to save block.",
      });
    } finally {
      setSaving(false);
    }
  };

  const deleteBlock = async (id: string) => {
    await fetch("/api/theme-builder", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "block", id }),
    });
    await load();
    if (selectedBlockId === id) {
      setSelectedBlockId(null);
      setDraftBlock({ name: "", kind: "header", layout: "stack", options: [] });
    }
  };

  const toggleOption = (option: ProfileOption) => {
    const exists = draftBlock.options.some((item) => item.key === option.key);
    setDraftBlock((current) => ({
      ...current,
      options: exists
        ? current.options.filter((item) => item.key !== option.key)
        : [...current.options, option],
    }));
  };

  const createTheme = () => {
    setSelectedThemeId(null);
    setSaveMessage(null);
    setDraftTheme({
      name: "",
      accentColor: "#4f46e5",
      typography: "Modern Sans",
      blockIds: [],
      blockEntryIds: {},
    });
    setIsThemeModalOpen(true);
  };

  const selectTheme = (theme: Theme) => {
    setSelectedThemeId(theme.id);
    setDraftTheme({
      name: theme.name,
      accentColor: theme.accentColor,
      typography: theme.typography,
      blockIds: theme.blockIds,
      blockEntryIds: theme.blockEntryIds,
    });
    setSaveMessage(null);
    setIsThemeModalOpen(true);
  };

  const saveTheme = async () => {
    if (!draftTheme.name.trim() || hasDuplicateThemeName) return;
    setSaving(true);
    setSaveMessage(null);
    try {
      const res = await fetch("/api/theme-builder", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "theme",
          id: selectedThemeId,
          ...draftTheme,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Unable to save theme");
      }
      const savedTheme = data as Theme;
      if (!savedTheme || typeof savedTheme.id !== "string") {
        throw new Error("Unable to save theme.");
      }
      await load();
      setSelectedThemeId(savedTheme.id);
      setDraftTheme({
        name: savedTheme.name,
        accentColor: savedTheme.accentColor,
        typography: savedTheme.typography,
        blockIds: Array.isArray(savedTheme.blockIds) ? savedTheme.blockIds : [],
        blockEntryIds: normalizeThemeBlockEntrySelections(
          savedTheme.blockEntryIds,
        ),
      });
      setSaveMessage({ type: "success", text: "Theme saved successfully." });
      setIsThemeModalOpen(false);
    } catch (error) {
      setSaveMessage({
        type: "error",
        text: error instanceof Error ? error.message : "Unable to save theme.",
      });
    } finally {
      setSaving(false);
    }
  };

  const deleteTheme = async (id: string) => {
    await fetch("/api/theme-builder", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "theme", id }),
    });
    await load();
    if (selectedThemeId === id) {
      setSelectedThemeId(null);
      setDraftTheme({
        name: "",
        accentColor: "#4f46e5",
        typography: "Modern Sans",
        blockIds: [],
        blockEntryIds: {},
      });
    }
  };

  const toggleThemeBlock = (id: string) => {
    setDraftTheme((current) => ({
      ...current,
      blockIds: current.blockIds.includes(id)
        ? current.blockIds.filter((blockId) => blockId !== id)
        : [...current.blockIds, id],
    }));
  };

  const toggleThemeBlockEntry = (
    blockId: string,
    field: MultiEntryProfileField,
    entryId: string,
  ) => {
    const allEntryIds = getSelectableProfileEntries(profile, field).map(
      (entry) => entry.id,
    );
    setDraftTheme((current) => {
      const selectedIds =
        current.blockEntryIds[blockId]?.[field] ?? allEntryIds;
      const nextSelectedIds = selectedIds.includes(entryId)
        ? selectedIds.filter((id) => id !== entryId)
        : [...selectedIds, entryId];

      return {
        ...current,
        blockEntryIds: {
          ...current.blockEntryIds,
          [blockId]: {
            ...current.blockEntryIds[blockId],
            [field]: nextSelectedIds,
          },
        },
      };
    });
  };

  const moveThemeBlock = (index: number, direction: -1 | 1) => {
    setDraftTheme((current) => {
      const nextIndex = index + direction;
      if (nextIndex < 0 || nextIndex >= current.blockIds.length) return current;
      const blockIds = [...current.blockIds];
      [blockIds[index], blockIds[nextIndex]] = [
        blockIds[nextIndex],
        blockIds[index],
      ];
      return { ...current, blockIds };
    });
  };

  const orderedThemeBlocks = [
    ...draftTheme.blockIds
      .map((id) => blocks.find((block) => block.id === id))
      .filter((block): block is ThemeBlock => Boolean(block)),
    ...blocks.filter((block) => !draftTheme.blockIds.includes(block.id)),
  ];

  if (loading) {
    return (
      <div className="flex min-h-64 items-center justify-center text-sm text-slate-400">
        Loading theme builder…
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-7xl">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="mb-1 text-sm font-medium text-indigo-600">
            Customization
          </p>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">
            Theme Builder
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            Create reusable profile blocks, then compose them into themes.
          </p>
        </div>
        <div className="flex rounded-xl border border-slate-200 bg-white p-1">
          <button
            onClick={() => setActiveTab("themes")}
            className={`rounded-lg px-4 py-2 text-sm font-medium transition ${activeTab === "themes" ? "bg-indigo-600 text-white shadow-sm" : "text-slate-600 hover:text-slate-900"}`}
          >
            Themes
          </button>
          <button
            onClick={() => setActiveTab("blocks")}
            className={`rounded-lg px-4 py-2 text-sm font-medium transition ${activeTab === "blocks" ? "bg-indigo-600 text-white shadow-sm" : "text-slate-600 hover:text-slate-900"}`}
          >
            Blocks
          </button>
        </div>
      </div>

      {activeTab === "blocks" ? (
        <>
          {blockSaveMessage?.type === "success" && (
            <p
              role="status"
              className="mb-4 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700"
            >
              {blockSaveMessage.text}
            </p>
          )}
          <div className="grid gap-5 lg:grid-cols-[280px_minmax(0,1fr)]">
            <section className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
              <button
                onClick={createBlock}
                className="mb-3 flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white hover:bg-slate-800"
              >
                + New block
              </button>
              <div className="space-y-1">
                {blocks.map((block) => (
                  <div
                    key={block.id}
                    className={`group flex items-center rounded-xl ${selectedBlockId === block.id ? "bg-indigo-50" : "hover:bg-slate-50"}`}
                  >
                    <button
                      onClick={() => selectBlock(block)}
                      className="flex-1 px-3 py-3 text-left"
                    >
                      <p className="text-sm font-semibold text-slate-800">
                        {block.name}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-400">
                        {block.kind} · {block.options.length} fields
                      </p>
                    </button>
                    <button
                      onClick={() => deleteBlock(block.id)}
                      className="mr-2 rounded-md px-2 py-1 text-xs text-slate-400 opacity-0 hover:bg-white hover:text-red-600 group-hover:opacity-100"
                      aria-label={`Delete ${block.name}`}
                    >
                      Delete
                    </button>
                  </div>
                ))}
                {blocks.length === 0 && (
                  <p className="px-3 py-8 text-center text-sm text-slate-400">
                    No blocks created yet.
                  </p>
                )}
              </div>
            </section>

            <BlockPreview
              profile={profile}
              block={{ id: selectedBlockId || "preview", ...draftBlock }}
              accentColor="#4f46e5"
            />
          </div>

          {isBlockModalOpen && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
              <button
                type="button"
                aria-label="Close block editor"
                disabled={saving}
                onClick={() => setIsBlockModalOpen(false)}
                className="absolute inset-0 bg-slate-950/40 backdrop-blur-sm disabled:cursor-wait"
              />
              <section
                role="dialog"
                aria-modal="true"
                aria-labelledby="block-modal-title"
                className="relative z-10 max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl sm:p-6"
              >
                <div className="mb-5 flex items-start justify-between gap-4">
                  <div>
                    <h2
                      id="block-modal-title"
                      className="text-lg font-semibold text-slate-900"
                    >
                      {selectedBlockId ? "Edit block" : "Create new block"}
                    </h2>
                    <p className="mt-1 text-sm text-slate-500">
                      Choose a name, layout, and profile fields for this block.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => setIsBlockModalOpen(false)}
                    className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50"
                    aria-label="Close block editor"
                  >
                    <svg
                      className="h-5 w-5"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={1.5}
                        d="M6 18L18 6M6 6l12 12"
                      />
                    </svg>
                  </button>
                </div>

                <form
                  onSubmit={(event) => {
                    event.preventDefault();
                    void saveBlock();
                  }}
                >
                  <label className="block text-sm font-medium text-slate-700">
                    Block name
                    <input
                      autoFocus
                      required
                      value={draftBlock.name}
                      aria-invalid={hasDuplicateBlockName}
                      onChange={(event) =>
                        setDraftBlock((current) => ({
                          ...current,
                          name: event.target.value,
                        }))
                      }
                      placeholder="e.g. Profile Header"
                      className="mt-2 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
                    />
                  </label>
                  {hasDuplicateBlockName && (
                    <p
                      id="block-name-duplicate"
                      role="alert"
                      className="mt-1 text-sm text-red-700"
                    >
                      A block with this name already exists.
                    </p>
                  )}

                  <label className="mt-4 block text-sm font-medium text-slate-700">
                    Block type
                    <select
                      value={draftBlock.kind}
                      onChange={(event) =>
                        setDraftBlock((current) => ({
                          ...current,
                          kind: event.target.value,
                        }))
                      }
                      className="mt-2 w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-indigo-400"
                    >
                      <option value="">Choose type</option>
                      {blockKinds.map((kind) => (
                        <option key={kind.value} value={kind.value}>
                          {kind.label}
                        </option>
                      ))}
                    </select>
                  </label>

                  <fieldset className="mt-5">
                    <legend className="text-sm font-medium text-slate-700">
                      Layout
                    </legend>
                    <div className="mt-2 grid grid-cols-2 gap-2">
                      {(["stack", "columns"] as const).map((layout) => (
                        <button
                          key={layout}
                          type="button"
                          onClick={() =>
                            setDraftBlock((current) => ({
                              ...current,
                              layout,
                            }))
                          }
                          className={`rounded-lg border px-3 py-2 text-sm capitalize ${draftBlock.layout === layout ? "border-indigo-500 bg-indigo-50 text-indigo-700" : "border-slate-200 text-slate-600"}`}
                        >
                          {layout}
                        </button>
                      ))}
                    </div>
                  </fieldset>

                  <fieldset className="mt-5">
                    <legend className="text-sm font-medium text-slate-700">
                      Profile fields
                    </legend>
                    <div className="mt-2 max-h-60 space-y-1 overflow-y-auto pr-1">
                      {profileOptions.map((option) => {
                        const checked = draftBlock.options.some(
                          (item) => item.key === option.key,
                        );
                        return (
                          <label
                            key={option.key}
                            className="flex cursor-pointer items-center justify-between rounded-lg px-2 py-2 text-sm hover:bg-slate-50"
                          >
                            <span>
                              <span className="font-medium text-slate-700">
                                {option.label}
                              </span>
                              <span className="ml-2 text-xs text-slate-400">
                                {option.type}
                              </span>
                            </span>
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleOption(option)}
                              className="h-4 w-4 accent-indigo-600"
                            />
                          </label>
                        );
                      })}
                    </div>
                  </fieldset>

                  {blockSaveMessage?.type === "error" && (
                    <p
                      role="alert"
                      className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700"
                    >
                      {blockSaveMessage.text}
                    </p>
                  )}

                  <div className="mt-6 flex justify-end gap-3 border-t border-slate-100 pt-4">
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => setIsBlockModalOpen(false)}
                      className="rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-50"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={
                        saving ||
                        !draftBlock.name.trim() ||
                        hasDuplicateBlockName
                      }
                      className="rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {saving ? "Saving…" : "Save block"}
                    </button>
                  </div>
                </form>
              </section>
            </div>
          )}
        </>
      ) : (
        <>
          {saveMessage?.type === "success" && (
            <p
              role="status"
              className="mb-4 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700"
            >
              {saveMessage.text}
            </p>
          )}
          <div className="grid gap-5 lg:grid-cols-[280px_minmax(0,1fr)]">
            <section className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
              <button
                onClick={createTheme}
                className="mb-3 flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white hover:bg-slate-800"
              >
                + New theme
              </button>
              <div className="space-y-1">
                {themes.map((theme) => (
                  <div
                    key={theme.id}
                    className={`group flex items-center rounded-xl ${selectedThemeId === theme.id ? "bg-indigo-50" : "hover:bg-slate-50"}`}
                  >
                    <button
                      onClick={() => selectTheme(theme)}
                      className="flex flex-1 items-center gap-3 px-3 py-3 text-left"
                    >
                      <span
                        className="h-8 w-8 rounded-full border-4 border-white shadow"
                        style={{ backgroundColor: theme.accentColor }}
                      />
                      <span>
                        <span className="block text-sm font-semibold text-slate-800">
                          {theme.name}
                        </span>
                        <span className="mt-0.5 block text-xs text-slate-400">
                          {theme.blockIds.length} blocks
                        </span>
                      </span>
                    </button>
                    <button
                      onClick={() => deleteTheme(theme.id)}
                      className="mr-2 rounded-md px-2 py-1 text-xs text-slate-400 opacity-0 hover:bg-white hover:text-red-600 group-hover:opacity-100"
                    >
                      Delete
                    </button>
                  </div>
                ))}
                {themes.length === 0 && (
                  <p className="px-3 py-8 text-center text-sm text-slate-400">
                    No themes created yet.
                  </p>
                )}
              </div>
            </section>

            <ThemePreview profile={profile} blocks={blocks} theme={draftTheme} />
          </div>

          {isThemeModalOpen && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
              <button
                type="button"
                aria-label="Close theme editor"
                disabled={saving}
                onClick={() => setIsThemeModalOpen(false)}
                className="absolute inset-0 bg-slate-950/40 backdrop-blur-sm disabled:cursor-wait"
              />
              <section
                role="dialog"
                aria-modal="true"
                aria-labelledby="theme-modal-title"
                className="relative z-10 max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl sm:p-6"
              >
                <div className="mb-5 flex items-start justify-between gap-4">
                  <div>
                    <h2
                      id="theme-modal-title"
                      className="text-lg font-semibold text-slate-900"
                    >
                      {selectedThemeId ? "Edit theme" : "Create new theme"}
                    </h2>
                    <p className="mt-1 text-sm text-slate-500">
                      Set the style and choose which blocks this theme uses.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => setIsThemeModalOpen(false)}
                    className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50"
                    aria-label="Close theme editor"
                  >
                    <svg
                      className="h-5 w-5"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={1.5}
                        d="M6 18L18 6M6 6l12 12"
                      />
                    </svg>
                  </button>
                </div>

                <form
                  onSubmit={(event) => {
                    event.preventDefault();
                    void saveTheme();
                  }}
                >
                  <label className="block text-sm font-medium text-slate-700">
                    Theme name
                    <input
                      autoFocus
                      required
                      value={draftTheme.name}
                      aria-invalid={hasDuplicateThemeName}
                      onChange={(event) =>
                        setDraftTheme((current) => ({
                          ...current,
                          name: event.target.value,
                        }))
                      }
                      placeholder="e.g. Modern Profile"
                      className="mt-2 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
                    />
                  </label>
                  {hasDuplicateThemeName && (
                    <p
                      id="theme-name-duplicate"
                      role="alert"
                      className="mt-1 text-sm text-red-700"
                    >
                      A theme with this name already exists.
                    </p>
                  )}

                  <label className="mt-4 block text-sm font-medium text-slate-700">
                    Accent color
                    <div className="mt-2 flex items-center gap-3">
                      <input
                        type="color"
                        value={draftTheme.accentColor}
                        onChange={(event) =>
                          setDraftTheme((current) => ({
                            ...current,
                            accentColor: event.target.value,
                          }))
                        }
                        className="h-10 w-12 cursor-pointer rounded-lg border border-slate-200 p-1"
                      />
                      <span className="text-sm text-slate-500">
                        {draftTheme.accentColor}
                      </span>
                    </div>
                  </label>

                  <label className="mt-4 block text-sm font-medium text-slate-700">
                    Typography
                    <select
                      value={draftTheme.typography}
                      onChange={(event) =>
                        setDraftTheme((current) => ({
                          ...current,
                          typography: event.target.value,
                        }))
                      }
                      className="mt-2 w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm"
                    >
                      <option>Modern Sans</option>
                      <option>Classic Serif</option>
                      <option>Clean Minimal</option>
                    </select>
                  </label>

                  <fieldset className="mt-5">
                    <legend className="text-sm font-medium text-slate-700">
                      Blocks in this theme
                    </legend>
                    <div className="mt-2 max-h-60 space-y-1 overflow-y-auto pr-1">
                      {orderedThemeBlocks.map((block) => {
                        const selectedIndex = draftTheme.blockIds.indexOf(
                          block.id,
                        );
                        const included = selectedIndex !== -1;
                        return (
                          <div
                            key={block.id}
                            className="space-y-2 rounded-lg border border-slate-100 p-2"
                          >
                            <div className="flex items-center">
                              <input
                                type="checkbox"
                                checked={included}
                                onChange={() => toggleThemeBlock(block.id)}
                                className="mr-3 h-4 w-4 accent-indigo-600"
                              />
                              <span className="min-w-0 flex-1 text-sm font-medium text-slate-700">
                                {block.name}
                              </span>
                              {included && (
                                <>
                                  <button
                                    type="button"
                                    disabled={selectedIndex === 0}
                                    onClick={() =>
                                      moveThemeBlock(selectedIndex, -1)
                                    }
                                    className="px-1.5 text-slate-400 hover:text-slate-700 disabled:cursor-not-allowed disabled:opacity-30"
                                    aria-label={`Move ${block.name} up`}
                                  >
                                    ↑
                                  </button>
                                  <button
                                    type="button"
                                    disabled={
                                      selectedIndex ===
                                      draftTheme.blockIds.length - 1
                                    }
                                    onClick={() =>
                                      moveThemeBlock(selectedIndex, 1)
                                    }
                                    className="px-1.5 text-slate-400 hover:text-slate-700 disabled:cursor-not-allowed disabled:opacity-30"
                                    aria-label={`Move ${block.name} down`}
                                  >
                                    ↓
                                  </button>
                                </>
                              )}
                            </div>
                            {included &&
                              block.options.map((option) => {
                                if (!isMultiEntryProfileField(option.key)) {
                                  return null;
                                }
                                const field = option.key;
                                const entries = getSelectableProfileEntries(
                                  profile,
                                  field,
                                );
                                if (entries.length === 0) return null;
                                const selectedIds =
                                  draftTheme.blockEntryIds[block.id]?.[
                                    field
                                  ] ?? entries.map((entry) => entry.id);

                                return (
                                  <fieldset
                                    key={`${block.id}-${field}`}
                                    className="ml-7 border-l border-slate-200 pl-3"
                                  >
                                    <legend className="px-1 text-xs font-medium text-slate-500">
                                      {option.label} entries
                                    </legend>
                                    <div className="space-y-1">
                                      {entries.map((entry) => (
                                        <label
                                          key={entry.id}
                                          className="flex cursor-pointer items-start gap-2 rounded px-1 py-1 text-xs text-slate-600 hover:bg-white"
                                        >
                                          <input
                                            type="checkbox"
                                            checked={selectedIds.includes(
                                              entry.id,
                                            )}
                                            onChange={() =>
                                              toggleThemeBlockEntry(
                                                block.id,
                                                field,
                                                entry.id,
                                              )
                                            }
                                            className="mt-0.5 h-3.5 w-3.5 shrink-0 accent-indigo-600"
                                          />
                                          <span className="min-w-0">
                                            {entry.label}
                                          </span>
                                        </label>
                                      ))}
                                    </div>
                                  </fieldset>
                                );
                              })}
                          </div>
                        );
                      })}
                      {blocks.length === 0 && (
                        <p className="py-4 text-center text-xs text-slate-400">
                          Create a block first.
                        </p>
                      )}
                    </div>
                  </fieldset>

                  {saveMessage?.type === "error" && (
                    <p
                      role="alert"
                      className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700"
                    >
                      {saveMessage.text}
                    </p>
                  )}

                  <div className="mt-6 flex justify-end gap-3 border-t border-slate-100 pt-4">
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => setIsThemeModalOpen(false)}
                      className="rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-50"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={
                        saving ||
                        !draftTheme.name.trim() ||
                        hasDuplicateThemeName
                      }
                      className="rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {saving ? "Saving…" : "Save theme"}
                    </button>
                  </div>
                </form>
              </section>
            </div>
          )}
        </>
      )}
    </div>
  );
}

function BlockPreview({
  profile,
  block,
  accentColor,
}: {
  profile: ProfileData | null;
  block: ThemeBlock;
  accentColor: string;
}) {
  return (
    <section className="min-h-[420px] overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 p-4 shadow-sm">
      <div className="mx-auto min-h-[390px] max-w-xl rounded-lg bg-white px-8 py-7 shadow-md">
        <div
          className="mb-6 h-1.5 w-16 rounded-full"
          style={{ backgroundColor: accentColor }}
        />
        <h3 className="text-lg font-bold text-slate-900">
          {block.name || "Untitled block"}
        </h3>
        {block.options.length === 0 ? (
          <p className="mt-4 text-sm text-slate-400">
            Select profile fields to preview this block.
          </p>
        ) : (
          <div
            className={`mt-5 ${block.layout === "columns" ? "grid grid-cols-2 gap-4" : "space-y-4"}`}
          >
            {block.options.map((option) => {
              const values = optionValue(profile, option);
              return (
                <div key={option.key}>
                  <p className="mb-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    {option.label}
                  </p>
                  {values.length ? (
                    <div className="space-y-1">
                      {values.map((value, index) =>
                        option.type === "link" ? (
                          <a
                            key={index}
                            href={value}
                            className="block break-all text-sm text-indigo-600"
                          >
                            {value}
                          </a>
                        ) : (
                          <p
                            key={index}
                            className="text-sm leading-5 text-slate-700"
                          >
                            {value}
                          </p>
                        ),
                      )}
                    </div>
                  ) : (
                    <p className="text-sm italic text-slate-300">
                      Not set in profile
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}

function ThemePreview({
  profile,
  blocks,
  theme,
}: {
  profile: ProfileData | null;
  blocks: ThemeBlock[];
  theme: Omit<Theme, "id">;
}) {
  const selectedBlocks = theme.blockIds
    .map((id) => blocks.find((block) => block.id === id))
    .filter((block): block is ThemeBlock => Boolean(block));
  return (
    <section className="min-h-[420px] overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 p-4 shadow-sm">
      <div
        className="mx-auto min-h-[390px] max-w-xl rounded-lg bg-white px-8 py-7 shadow-md"
        style={{
          fontFamily:
            theme.typography === "Classic Serif"
              ? "Georgia, serif"
              : "Inter, Arial, sans-serif",
        }}
      >
        <div className="mb-6 flex items-center justify-between">
          <h3 className="text-lg font-bold text-slate-900">
            {theme.name || "Untitled theme"}
          </h3>
          <span
            className="h-3 w-3 rounded-full"
            style={{ backgroundColor: theme.accentColor }}
          />
        </div>
        {selectedBlocks.length === 0 ? (
          <p className="mt-20 text-center text-sm text-slate-400">
            Select blocks to preview this theme.
          </p>
        ) : (
          <div className="space-y-6">
            {selectedBlocks.map((block) => (
              <div key={block.id} className="border-t border-slate-100 pt-5">
                <h4
                  className="mb-3 text-xs font-bold uppercase tracking-wider"
                  style={{ color: theme.accentColor }}
                >
                  {block.name}
                </h4>
                {block.options.length === 0 ? (
                  <p className="text-sm text-slate-400">
                    No profile fields configured.
                  </p>
                ) : (
                  <div
                    className={
                      block.layout === "columns"
                        ? "grid grid-cols-2 gap-4"
                        : "space-y-3"
                    }
                  >
                    {block.options.map((option) => {
                      const selectedIds = isMultiEntryProfileField(option.key)
                        ? theme.blockEntryIds[block.id]?.[option.key]
                        : undefined;
                      const values = optionValue(
                        profile,
                        option,
                        selectedIds,
                      );
                      return (
                        <div key={option.key}>
                          <p className="mb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                            {option.label}
                          </p>
                          {values.length ? (
                            values.map((value, index) => (
                              <p
                                key={index}
                                className="break-words text-sm leading-5 text-slate-700"
                              >
                                {value}
                              </p>
                            ))
                          ) : (
                            <p className="text-xs italic text-slate-300">
                              {selectedIds
                                ? "No entries selected"
                                : "Not set"}
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
