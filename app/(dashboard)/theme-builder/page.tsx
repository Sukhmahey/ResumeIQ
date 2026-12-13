"use client";

import { useEffect, useState } from "react";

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

function optionValue(
  profile: ProfileData | null,
  option: ProfileOption,
): string[] {
  if (!profile) return [];
  const value = profile[option.key as keyof ProfileData];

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
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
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
  });

  const load = async () => {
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
      }));
      setProfile(data.profile);
      setBlocks(loadedBlocks);
      setThemes(loadedThemes);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const createBlock = () => {
    setSelectedBlockId(null);
    setDraftBlock({ name: "", kind: "header", layout: "stack", options: [] });
  };

  const selectBlock = (block: ThemeBlock) => {
    setSelectedBlockId(block.id);
    setDraftBlock({
      name: block.name,
      kind: block.kind,
      layout: block.layout,
      options: block.options,
    });
  };

  const saveBlock = async () => {
    if (!draftBlock.name.trim()) return;
    setSaving(true);
    setSaveMessage(null);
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
      await load();
      setSaveMessage({ type: "success", text: "Block saved successfully." });
    } catch (error) {
      setSaveMessage({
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
    setDraftTheme({
      name: "",
      accentColor: "#4f46e5",
      typography: "Modern Sans",
      blockIds: [],
    });
  };

  const selectTheme = (theme: Theme) => {
    setSelectedThemeId(theme.id);
    setDraftTheme({
      name: theme.name,
      accentColor: theme.accentColor,
      typography: theme.typography,
      blockIds: theme.blockIds,
    });
  };

  const saveTheme = async () => {
    if (!draftTheme.name.trim()) return;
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
      if (!res.ok) throw new Error("Unable to save theme");
      setSaveMessage({ type: "success", text: "Theme saved successfully." });
      await load();
    } catch (error) {
      setSaveMessage({ type: "error", text: (error as Error).message });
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
  };

  const toggleThemeBlock = (id: string) => {
    setDraftTheme((current) => ({
      ...current,
      blockIds: current.blockIds.includes(id)
        ? current.blockIds.filter((blockId) => blockId !== id)
        : [...current.blockIds, id],
    }));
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
            Manage Blocks
          </button>
        </div>
      </div>

      {activeTab === "blocks" ? (
        <div className="grid gap-5 lg:grid-cols-[280px_minmax(260px,0.8fr)_minmax(300px,1.2fr)]">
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
                    <p
                      className={`text-sm font-semibold ${selectedBlockId === block.id ? "text-indigo-700" : "text-slate-800"}`}
                    >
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

          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-sm font-bold uppercase tracking-wide text-slate-400">
              Block options
            </h2>
            <label className="mt-5 block text-sm font-medium text-slate-700">
              Block name
              <input
                value={draftBlock.name}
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
                {["stack", "columns"].map((layout) => (
                  <button
                    key={layout}
                    type="button"
                    onClick={() =>
                      setDraftBlock((current) => ({
                        ...current,
                        layout: layout as "stack" | "columns",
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
              <div className="mt-2 max-h-72 space-y-1 overflow-y-auto pr-1">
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

            <button
              onClick={saveBlock}
              disabled={saving || !draftBlock.name.trim()}
              className="mt-5 w-full rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saving ? "Saving…" : "Save block"}
            </button>
            {saveMessage && (
              <p
                className={`mt-3 rounded-lg px-3 py-2 text-sm ${saveMessage.type === "success" ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700"}`}
              >
                {saveMessage.text}
              </p>
            )}
          </section>

          <BlockPreview
            profile={profile}
            block={{ id: selectedBlockId || "preview", ...draftBlock }}
            accentColor="#4f46e5"
          />
        </div>
      ) : (
        <div className="grid gap-5 lg:grid-cols-[280px_minmax(260px,0.8fr)_minmax(320px,1.2fr)]">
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

          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-sm font-bold uppercase tracking-wide text-slate-400">
              Theme options
            </h2>
            <label className="mt-5 block text-sm font-medium text-slate-700">
              Theme name
              <input
                value={draftTheme.name}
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
              <div className="mt-2 space-y-1">
                {blocks.map((block) => {
                  const selectedIndex = draftTheme.blockIds.indexOf(block.id);
                  const included = selectedIndex !== -1;
                  return (
                    <div
                      key={block.id}
                      className="flex items-center rounded-lg border border-slate-100 px-3 py-2"
                    >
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
                            onClick={() => moveThemeBlock(selectedIndex, -1)}
                            className="px-1.5 text-slate-400 hover:text-slate-700"
                            aria-label="Move up"
                          >
                            ↑
                          </button>
                          <button
                            onClick={() => moveThemeBlock(selectedIndex, 1)}
                            className="px-1.5 text-slate-400 hover:text-slate-700"
                            aria-label="Move down"
                          >
                            ↓
                          </button>
                        </>
                      )}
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

            <button
              onClick={saveTheme}
              disabled={saving || !draftTheme.name.trim()}
              className="mt-5 w-full rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saving ? "Saving…" : "Save theme"}
            </button>
            {saveMessage && (
              <p
                className={`mt-3 text-sm ${saveMessage.type === "error" ? "text-red-600" : "text-green-600"}`}
              >
                {saveMessage.text}
              </p>
            )}
          </section>

          <ThemePreview profile={profile} blocks={blocks} theme={draftTheme} />
        </div>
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
                      const values = optionValue(profile, option);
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
                              Not set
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
