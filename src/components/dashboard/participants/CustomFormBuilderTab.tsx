"use client";

import { useState, type FormEvent } from "react";
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  ClipboardList,
  Plus,
  Save,
  Sparkles,
  Trash2,
} from "lucide-react";
import type {
  CustomFormField,
  EventRegistrationFormConfig,
  FormFieldType,
} from "@/types/participant-management";

interface CustomFormBuilderTabProps {
  eventTitle: string;
  config: EventRegistrationFormConfig;
  onSaveConfig: (next: EventRegistrationFormConfig) => void;
}

const FIELD_TYPES: Array<{ value: FormFieldType; label: string }> = [
  { value: "text", label: "Short Text" },
  { value: "select", label: "Dropdown Choice" },
  { value: "checkbox", label: "Checkbox Agreement" },
  { value: "tel", label: "Phone / Contact" },
  { value: "number", label: "Number" },
  { value: "textarea", label: "Long Paragraph" },
];

const QUICK_PRESETS: Array<Omit<CustomFormField, "id">> = [
  {
    label: "Dietary Preferences",
    type: "select",
    required: false,
    options: ["No Preference", "Vegetarian", "Vegan", "Gluten-Free", "Halal"],
  },
  {
    label: "Emergency Contact Name & Phone",
    type: "text",
    placeholder: "e.g., Hari Prasad · +977 98...",
    required: true,
  },
  {
    label: "T-Shirt / Cultural Badge Size",
    type: "select",
    required: false,
    options: ["S", "M", "L", "XL", "XXL"],
  },
  {
    label: "How did you hear about this event?",
    type: "select",
    required: false,
    options: ["Instagram", "Facebook", "Community Word of Mouth", "Newsletter"],
  },
];

export function CustomFormBuilderTab({
  eventTitle,
  config,
  onSaveConfig,
}: CustomFormBuilderTabProps) {
  const [draft, setDraft] = useState<EventRegistrationFormConfig>(config);
  const [newLabel, setNewLabel] = useState("");
  const [newType, setNewType] = useState<FormFieldType>("text");
  const [newPlaceholder, setNewPlaceholder] = useState("");
  const [newOptions, setNewOptions] = useState("Option 1, Option 2, Option 3");
  const [newRequired, setNewRequired] = useState(false);

  // Preview state
  const [previewValues, setPreviewValues] = useState<
    Record<string, string | boolean>
  >({});

  function updateDraft(patch: Partial<EventRegistrationFormConfig>) {
    setDraft((prev) => ({ ...prev, ...patch }));
  }

  function handleAddField(e: FormEvent) {
    e.preventDefault();
    if (!newLabel.trim()) return;

    const field: CustomFormField = {
      id: `field_${Date.now()}`,
      label: newLabel.trim(),
      type: newType,
      placeholder:
        newType === "select" || newType === "checkbox"
          ? undefined
          : newPlaceholder.trim() || "Enter your response",
      required: newRequired,
      options:
        newType === "select"
          ? newOptions
              .split(",")
              .map((o) => o.trim())
              .filter(Boolean)
          : undefined,
    };

    updateDraft({ fields: [...draft.fields, field] });
    setNewLabel("");
    setNewPlaceholder("");
    setNewRequired(false);
  }

  function handleAddPreset(preset: Omit<CustomFormField, "id">) {
    const field: CustomFormField = {
      ...preset,
      id: `field_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
    };
    updateDraft({ fields: [...draft.fields, field] });
  }

  function handleMoveField(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= draft.fields.length) return;
    const copy = [...draft.fields];
    const [removed] = copy.splice(index, 1);
    copy.splice(target, 0, removed);
    updateDraft({ fields: copy });
  }

  function handleRemoveField(id: string) {
    updateDraft({ fields: draft.fields.filter((f) => f.id !== id) });
  }

  function handleToggleFieldRequired(id: string) {
    updateDraft({
      fields: draft.fields.map((f) =>
        f.id === id ? { ...f, required: !f.required } : f
      ),
    });
  }

  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
      {/* Left: Form Builder Controls (7 cols) */}
      <div className="space-y-6 xl:col-span-7">
        {/* General Registration Settings */}
        <div className="rounded-2xl border border-[#E8E1D7] bg-white p-6 shadow-xs">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-[#E8E1D7] pb-4">
            <div>
              <h2 className="font-serif text-lg font-bold text-[#702832]">
                Registration Form Configuration
              </h2>
              <p className="text-xs text-[#78716C]">
                Customize fields shown to participants when registering for{" "}
                <strong className="text-[#292524]">{eventTitle}</strong>.
              </p>
            </div>

            <button
              type="button"
              onClick={() => onSaveConfig(draft)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#702832] px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-[#5C1E26] self-start sm:self-auto"
            >
              <Save className="h-3.5 w-3.5" />
              Save Form Schema
            </button>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {[
              {
                key: "enabled" as const,
                label: "Enable Custom Fields",
                desc: "Render custom questions inside registration modal",
              },
              {
                key: "collectDietary" as const,
                label: "Dietary & Accessibility",
                desc: "Include dedicated dietary & support prompt",
              },
              {
                key: "allowPlusOne" as const,
                label: "Allow +1 Companion",
                desc: "Let guests declare an accompanying +1 guest",
              },
              {
                key: "requireConfirmation" as const,
                label: "Require RSVP Confirmation",
                desc: "Checkbox confirming attendance commitment",
              },
            ].map((toggle) => (
              <label
                key={toggle.key}
                className="flex cursor-pointer items-start gap-3 rounded-xl border border-[#E8E1D7] bg-[#F8F5EE]/50 p-3.5 transition hover:border-[#B69252]"
              >
                <input
                  type="checkbox"
                  checked={draft[toggle.key]}
                  onChange={(e) =>
                    updateDraft({ [toggle.key]: e.target.checked })
                  }
                  className="mt-0.5 accent-[#702832]"
                />
                <div>
                  <p className="text-xs font-bold text-[#292524]">
                    {toggle.label}
                  </p>
                  <p className="text-[11px] text-[#78716C]">{toggle.desc}</p>
                </div>
              </label>
            ))}
          </div>

          <div className="mt-4">
            <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-[#78716C]">
              Post-Registration Confirmation Message
            </label>
            <input
              type="text"
              value={draft.confirmationMessage}
              onChange={(e) =>
                updateDraft({ confirmationMessage: e.target.value })
              }
              className="w-full rounded-xl border border-[#E8E1D7] bg-[#F8F5EE] px-3.5 py-2 text-xs sm:text-sm text-[#292524] focus:border-[#702832] focus:outline-none"
            />
          </div>
        </div>

        {/* Active Custom Fields List */}
        <div className="rounded-2xl border border-[#E8E1D7] bg-white p-6 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <ClipboardList className="h-4 w-4 text-[#B69252]" />
              <h3 className="font-serif text-base font-bold text-[#702832]">
                Custom Form Fields ({draft.fields.length})
              </h3>
            </div>
            <span className="text-[11px] text-[#78716C]">
              Core fields (Name, Email) are always included
            </span>
          </div>

          {draft.fields.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#E8E1D7] p-6 text-center text-xs text-[#78716C]">
              No custom fields added yet. Add a field below or click a quick preset.
            </div>
          ) : (
            <div className="space-y-2.5">
              {draft.fields.map((field, idx) => (
                <div
                  key={field.id}
                  className="flex flex-col gap-2 rounded-xl border border-[#E8E1D7] bg-[#F8F5EE]/40 p-3.5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-xs sm:text-sm text-[#292524]">
                        {field.label}
                      </span>
                      <span className="rounded bg-white px-2 py-0.5 text-[10px] font-bold uppercase text-[#702832] border border-[#E8E1D7]">
                        {field.type}
                      </span>
                      {field.required && (
                        <span className="rounded bg-rose-50 px-2 py-0.5 text-[10px] font-bold text-rose-700">
                          Required
                        </span>
                      )}
                    </div>
                    {field.options && field.options.length > 0 && (
                      <p className="mt-1 text-[11px] text-[#78716C]">
                        Options: {field.options.join(" · ")}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleToggleFieldRequired(field.id)}
                      className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition ${
                        field.required
                          ? "border-rose-200 bg-rose-50 text-rose-700"
                          : "border-[#E8E1D7] bg-white text-[#78716C] hover:text-[#292524]"
                      }`}
                    >
                      {field.required ? "Required" : "Optional"}
                    </button>

                    <button
                      type="button"
                      onClick={() => handleMoveField(idx, -1)}
                      disabled={idx === 0}
                      aria-label="Move field up"
                      className="rounded-lg border border-[#E8E1D7] bg-white p-1.5 text-[#78716C] hover:text-[#702832] disabled:opacity-40"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>

                    <button
                      type="button"
                      onClick={() => handleMoveField(idx, 1)}
                      disabled={idx === draft.fields.length - 1}
                      aria-label="Move field down"
                      className="rounded-lg border border-[#E8E1D7] bg-white p-1.5 text-[#78716C] hover:text-[#702832] disabled:opacity-40"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>

                    <button
                      type="button"
                      onClick={() => handleRemoveField(field.id)}
                      aria-label={`Delete ${field.label}`}
                      className="rounded-lg border border-transparent p-1.5 text-[#78716C] hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Quick Presets */}
          <div className="mt-5 border-t border-[#E8E1D7] pt-4">
            <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-[#78716C]">
              Quick Cultural Event Presets
            </p>
            <div className="flex flex-wrap gap-2">
              {QUICK_PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => handleAddPreset(preset)}
                  className="inline-flex items-center gap-1 rounded-full border border-[#B69252]/40 bg-[#F8F5EE] px-3 py-1 text-xs font-medium text-[#702832] transition hover:border-[#702832] hover:bg-[#F5D7B9]/40"
                >
                  <Plus className="h-3 w-3" />
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          {/* Add New Field Form */}
          <form
            onSubmit={handleAddField}
            className="mt-5 space-y-3 rounded-xl border border-[#E8E1D7] bg-[#F8F5EE]/50 p-4"
          >
            <p className="text-xs font-bold text-[#702832]">
              Add Custom Registration Field
            </p>

            <div className="grid gap-3 sm:grid-cols-2">
              <input
                type="text"
                required
                value={newLabel}
                onChange={(e) => setNewLabel(e.target.value)}
                placeholder="Field question / label"
                className="rounded-lg border border-[#E8E1D7] bg-white px-3 py-2 text-xs sm:text-sm focus:border-[#702832] focus:outline-none"
              />
              <select
                value={newType}
                onChange={(e) => setNewType(e.target.value as FormFieldType)}
                className="rounded-lg border border-[#E8E1D7] bg-white px-3 py-2 text-xs sm:text-sm focus:border-[#702832] focus:outline-none"
              >
                {FIELD_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>

            {newType === "select" ? (
              <input
                type="text"
                value={newOptions}
                onChange={(e) => setNewOptions(e.target.value)}
                placeholder="Comma-separated options (e.g., Morning, Afternoon, Evening)"
                className="w-full rounded-lg border border-[#E8E1D7] bg-white px-3 py-2 text-xs sm:text-sm focus:border-[#702832] focus:outline-none"
              />
            ) : newType !== "checkbox" ? (
              <input
                type="text"
                value={newPlaceholder}
                onChange={(e) => setNewPlaceholder(e.target.value)}
                placeholder="Placeholder text (optional)"
                className="w-full rounded-lg border border-[#E8E1D7] bg-white px-3 py-2 text-xs sm:text-sm focus:border-[#702832] focus:outline-none"
              />
            ) : null}

            <div className="flex flex-wrap items-center justify-between gap-3">
              <label className="flex items-center gap-2 text-xs font-medium text-[#292524]">
                <input
                  type="checkbox"
                  checked={newRequired}
                  onChange={(e) => setNewRequired(e.target.checked)}
                  className="accent-[#702832]"
                />
                Make this field required
              </label>

              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#702832] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#5C1E26]"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Field
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* Right: Live Participant Registration Modal Preview (5 cols) */}
      <div className="xl:col-span-5">
        <div className="sticky top-6 rounded-2xl border border-[#B69252]/40 bg-white p-6 shadow-sm">
          <div className="mb-4 flex items-center justify-between border-b border-[#E8E1D7] pb-3">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-[#B69252]" />
              <h3 className="font-serif text-base font-bold text-[#702832]">
                Live Participant Form Preview
              </h3>
            </div>
            <span className="rounded-full bg-[#F8F5EE] px-2.5 py-0.5 text-[10px] font-bold uppercase text-[#B69252] border border-[#E8E1D7]">
              {draft.enabled ? "Active on Event Page" : "Custom Fields Paused"}
            </span>
          </div>

          <div className="space-y-3.5 text-xs">
            <div className="grid grid-cols-2 gap-3 opacity-80">
              <div>
                <label className="mb-1 block font-medium text-[#292524]">
                  Name *
                </label>
                <input
                  disabled
                  value="Bikash Shrestha"
                  className="w-full rounded-lg border border-[#E8E1D7] bg-[#F8F5EE] px-3 py-2 text-[#78716C]"
                />
              </div>
              <div>
                <label className="mb-1 block font-medium text-[#292524]">
                  Email *
                </label>
                <input
                  disabled
                  value="bikash@example.com"
                  className="w-full rounded-lg border border-[#E8E1D7] bg-[#F8F5EE] px-3 py-2 text-[#78716C]"
                />
              </div>
            </div>

            {draft.enabled &&
              draft.fields.map((field) => (
                <div key={field.id}>
                  {field.type === "checkbox" ? (
                    <label className="flex items-start gap-2 rounded-lg border border-[#E8E1D7] bg-[#F8F5EE]/50 p-2.5 text-[#292524]">
                      <input
                        type="checkbox"
                        checked={Boolean(previewValues[field.id])}
                        onChange={(e) =>
                          setPreviewValues((prev) => ({
                            ...prev,
                            [field.id]: e.target.checked,
                          }))
                        }
                        className="mt-0.5 accent-[#702832]"
                      />
                      <span>
                        {field.label}
                        {field.required && (
                          <span className="ml-1 text-rose-600">*</span>
                        )}
                      </span>
                    </label>
                  ) : (
                    <>
                      <label className="mb-1 block font-medium text-[#292524]">
                        {field.label}
                        {field.required && (
                          <span className="ml-1 text-rose-600">*</span>
                        )}
                      </label>
                      {field.type === "select" ? (
                        <select
                          value={String(previewValues[field.id] ?? "")}
                          onChange={(e) =>
                            setPreviewValues((prev) => ({
                              ...prev,
                              [field.id]: e.target.value,
                            }))
                          }
                          className="w-full rounded-lg border border-[#E8E1D7] bg-[#F8F5EE] px-3 py-2 text-[#292524]"
                        >
                          <option value="">Select an option...</option>
                          {(field.options ?? []).map((opt) => (
                            <option key={opt} value={opt}>
                              {opt}
                            </option>
                          ))}
                        </select>
                      ) : field.type === "textarea" ? (
                        <textarea
                          rows={2}
                          placeholder={field.placeholder}
                          className="w-full resize-none rounded-lg border border-[#E8E1D7] bg-[#F8F5EE] px-3 py-2"
                        />
                      ) : (
                        <input
                          type={field.type}
                          placeholder={field.placeholder}
                          className="w-full rounded-lg border border-[#E8E1D7] bg-[#F8F5EE] px-3 py-2"
                        />
                      )}
                    </>
                  )}
                </div>
              ))}

            {draft.collectDietary && (
              <div>
                <label className="mb-1 block font-medium text-[#292524]">
                  Dietary Needs / Accessibility (optional)
                </label>
                <input
                  type="text"
                  placeholder="Vegetarian, wheelchair seating, etc."
                  className="w-full rounded-lg border border-[#E8E1D7] bg-[#F8F5EE] px-3 py-2"
                />
              </div>
            )}

            {draft.allowPlusOne && (
              <div>
                <label className="mb-1 block font-medium text-[#292524]">
                  Accompanying Guest (+1 Name, optional)
                </label>
                <input
                  type="text"
                  placeholder="Enter companion's full name"
                  className="w-full rounded-lg border border-[#E8E1D7] bg-[#F8F5EE] px-3 py-2"
                />
              </div>
            )}

            <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-3 text-[11px] text-emerald-800">
              <div className="flex items-center gap-1.5 font-bold">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Confirmation Message Preview
              </div>
              <p className="mt-1">{draft.confirmationMessage}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
