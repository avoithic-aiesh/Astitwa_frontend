"use client";

import { useMemo, useState, type FormEvent } from "react";
import {
  CheckCircle2,
  Download,
  Eye,
  Mail,
  Plus,
  Search,
  Sparkles,
  Trash2,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import type {
  CustomFormField,
  GuestCategory,
  RsvpStatus,
  UnifiedParticipant,
} from "@/types/participant-management";

interface GuestListRsvpTabProps {
  eventTitle: string;
  capacity: number;
  participants: UnifiedParticipant[];
  customFields: CustomFormField[];
  onAddGuest: (guest: {
    fullName: string;
    email: string;
    phone?: string;
    category: GuestCategory;
    rsvpStatus: RsvpStatus;
    plusOneCount?: number;
    dietary?: string;
    notes?: string;
  }) => void;
  onUpdateRsvp: (participant: UnifiedParticipant, status: RsvpStatus) => void;
  onUpdateCategory: (
    participant: UnifiedParticipant,
    category: GuestCategory
  ) => void;
  onRemoveGuest: (guestId: string) => void;
  onNotify: (msg: string) => void;
}

const RSVP_BADGE_STYLES: Record<RsvpStatus, string> = {
  CONFIRMED: "border-emerald-200 bg-emerald-50 text-emerald-700",
  INVITED: "border-amber-200 bg-amber-50 text-amber-800",
  PENDING: "border-blue-200 bg-blue-50 text-blue-700",
  WAITLISTED: "border-purple-200 bg-purple-50 text-purple-700",
  DECLINED: "border-rose-200 bg-rose-50 text-rose-700",
};

const RSVP_LABELS: Record<RsvpStatus, string> = {
  CONFIRMED: "Confirmed",
  INVITED: "Invited",
  PENDING: "Pending",
  WAITLISTED: "Waitlisted",
  DECLINED: "Declined",
};

const CATEGORIES: GuestCategory[] = [
  "Participant",
  "VIP Guest",
  "Speaker",
  "Volunteer",
  "Media",
];

function formatShortDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString("en-NP", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function escapeCsv(value: string | number | boolean | undefined): string {
  const str = String(value ?? "");
  if (/[",\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function GuestListRsvpTab({
  eventTitle,
  capacity,
  participants,
  customFields,
  onAddGuest,
  onUpdateRsvp,
  onUpdateCategory,
  onRemoveGuest,
  onNotify,
}: GuestListRsvpTabProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [rsvpFilter, setRsvpFilter] = useState<"ALL" | RsvpStatus>("ALL");
  const [categoryFilter, setCategoryFilter] = useState<"ALL" | GuestCategory>(
    "ALL"
  );
  const [showAddModal, setShowAddModal] = useState(false);
  const [inspected, setInspected] = useState<UnifiedParticipant | null>(null);

  // Add Guest form state
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [category, setCategory] = useState<GuestCategory>("VIP Guest");
  const [rsvpStatus, setRsvpStatus] = useState<RsvpStatus>("CONFIRMED");
  const [plusOneCount, setPlusOneCount] = useState("0");
  const [dietary, setDietary] = useState("");
  const [notes, setNotes] = useState("");
  const [formError, setFormError] = useState("");

  const counts = useMemo(() => {
    const confirmed = participants.filter(
      (p) => p.rsvpStatus === "CONFIRMED"
    ).length;
    const invited = participants.filter(
      (p) => p.rsvpStatus === "INVITED" || p.rsvpStatus === "PENDING"
    ).length;
    const waitlisted = participants.filter(
      (p) => p.rsvpStatus === "WAITLISTED"
    ).length;
    const declined = participants.filter(
      (p) => p.rsvpStatus === "DECLINED"
    ).length;
    const plusOnes = participants.reduce(
      (sum, p) => sum + (p.plusOneCount ?? 0),
      0
    );
    return {
      total: participants.length,
      confirmed,
      invited,
      waitlisted,
      declined,
      seatsCommitted: confirmed + plusOnes,
    };
  }, [participants]);

  const filteredParticipants = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return participants.filter((p) => {
      if (rsvpFilter !== "ALL" && p.rsvpStatus !== rsvpFilter) return false;
      if (categoryFilter !== "ALL" && p.category !== categoryFilter) {
        return false;
      }
      if (!q) return true;
      return (
        p.fullName.toLowerCase().includes(q) ||
        p.email.toLowerCase().includes(q) ||
        p.passCode.toLowerCase().includes(q) ||
        (p.phone ?? "").toLowerCase().includes(q)
      );
    });
  }, [participants, searchQuery, rsvpFilter, categoryFilter]);

  function handleAddSubmit(e: FormEvent) {
    e.preventDefault();
    if (fullName.trim().length < 2) {
      setFormError("Please enter the guest's full name.");
      return;
    }
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
      setFormError("Please enter a valid email address.");
      return;
    }

    onAddGuest({
      fullName,
      email,
      phone,
      category,
      rsvpStatus,
      plusOneCount: Math.max(0, Number(plusOneCount) || 0),
      dietary,
      notes,
    });

    setFullName("");
    setEmail("");
    setPhone("");
    setCategory("VIP Guest");
    setRsvpStatus("CONFIRMED");
    setPlusOneCount("0");
    setDietary("");
    setNotes("");
    setFormError("");
    setShowAddModal(false);
  }

  function handleExportCsv() {
    const headers = [
      "Pass Code",
      "Full Name",
      "Email",
      "Phone",
      "Category",
      "RSVP Status",
      "Plus Ones",
      "Dietary",
      "Attended",
      "Registered At",
    ];
    const rows = filteredParticipants.map((p) => [
      p.passCode,
      p.fullName,
      p.email,
      p.phone ?? "",
      p.category,
      p.rsvpStatus,
      p.plusOneCount ?? 0,
      p.dietary ?? "",
      p.attended ? "Yes" : "No",
      p.registeredAt,
    ]);
    const csv = [headers, ...rows]
      .map((line) => line.map(escapeCsv).join(","))
      .join("\n");

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${eventTitle
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")}-guest-list.csv`;
    link.click();
    URL.revokeObjectURL(url);
    onNotify(`Exported ${filteredParticipants.length} guest records to CSV.`);
  }

  return (
    <div className="space-y-6">
      {/* Summary Strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        <div className="rounded-xl border border-[#E8E1D7] bg-white p-4 shadow-xs">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#78716C]">
            Total Listed
          </p>
          <p className="mt-1 font-serif text-2xl font-bold text-[#702832]">
            {counts.total}
          </p>
          <p className="text-[11px] text-[#78716C]">
            Capacity: {capacity} seats
          </p>
        </div>

        <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/40 p-4 shadow-xs">
          <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-800">
            RSVP Confirmed
          </p>
          <p className="mt-1 font-serif text-2xl font-bold text-emerald-700">
            {counts.confirmed}
          </p>
          <p className="text-[11px] text-emerald-700/80">
            {counts.seatsCommitted} total seats w/ +1s
          </p>
        </div>

        <div className="rounded-xl border border-amber-200/80 bg-amber-50/40 p-4 shadow-xs">
          <p className="text-[11px] font-bold uppercase tracking-wider text-amber-800">
            Invited / Pending
          </p>
          <p className="mt-1 font-serif text-2xl font-bold text-amber-700">
            {counts.invited}
          </p>
          <p className="text-[11px] text-amber-800/80">Awaiting response</p>
        </div>

        <div className="rounded-xl border border-purple-200/80 bg-purple-50/40 p-4 shadow-xs">
          <p className="text-[11px] font-bold uppercase tracking-wider text-purple-800">
            Waitlisted
          </p>
          <p className="mt-1 font-serif text-2xl font-bold text-purple-700">
            {counts.waitlisted}
          </p>
          <p className="text-[11px] text-purple-700/80">Ready to promote</p>
        </div>

        <div className="col-span-2 sm:col-span-1 rounded-xl border border-[#E8E1D7] bg-white p-4 shadow-xs">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#78716C]">
            Declined
          </p>
          <p className="mt-1 font-serif text-2xl font-bold text-[#665355]">
            {counts.declined}
          </p>
          <p className="text-[11px] text-[#78716C]">Freed capacity</p>
        </div>
      </div>

      {/* Controls Bar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-[#E8E1D7] bg-white p-4 shadow-xs lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#78716C]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search guest name, email, phone, or pass code..."
              className="w-full rounded-xl border border-[#E8E1D7] bg-[#F8F5EE] py-2 pl-10 pr-4 text-xs sm:text-sm text-[#292524] focus:border-[#702832] focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Filter by RSVP status"
              value={rsvpFilter}
              onChange={(e) =>
                setRsvpFilter(e.target.value as "ALL" | RsvpStatus)
              }
              className="rounded-xl border border-[#E8E1D7] bg-[#F8F5EE] px-3 py-2 text-xs font-semibold text-[#292524] focus:border-[#702832] focus:outline-none"
            >
              <option value="ALL">All RSVPs</option>
              <option value="CONFIRMED">Confirmed</option>
              <option value="INVITED">Invited</option>
              <option value="PENDING">Pending</option>
              <option value="WAITLISTED">Waitlisted</option>
              <option value="DECLINED">Declined</option>
            </select>

            <select
              aria-label="Filter by guest category"
              value={categoryFilter}
              onChange={(e) =>
                setCategoryFilter(e.target.value as "ALL" | GuestCategory)
              }
              className="rounded-xl border border-[#E8E1D7] bg-[#F8F5EE] px-3 py-2 text-xs font-semibold text-[#292524] focus:border-[#702832] focus:outline-none"
            >
              <option value="ALL">All Categories</option>
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#E8E1D7] bg-[#F8F5EE] px-3.5 py-2 text-xs font-semibold text-[#702832] transition hover:border-[#B69252] hover:bg-[#F5D7B9]/40"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </button>

          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#702832] px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-[#5C1E26]"
          >
            <UserPlus className="h-3.5 w-3.5" />
            Add VIP / Guest
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-2xl border border-[#E8E1D7] bg-white shadow-xs">
        {filteredParticipants.length === 0 ? (
          <div className="p-10 text-center">
            <Users className="mx-auto h-9 w-9 text-[#B69252]" />
            <h3 className="mt-3 font-serif text-lg font-bold text-[#702832]">
              No matching participants or guests
            </h3>
            <p className="mt-1 text-xs text-[#78716C]">
              Try adjusting your filters or add a VIP / invited guest manually.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="border-b border-[#E8E1D7] bg-[#F8F5EE] text-[11px] font-bold uppercase tracking-wider text-[#78716C]">
                <tr>
                  <th className="px-4 py-3.5">Pass</th>
                  <th className="px-4 py-3.5">Guest / Participant</th>
                  <th className="px-4 py-3.5">Category</th>
                  <th className="px-4 py-3.5">RSVP Status</th>
                  <th className="px-4 py-3.5">Check-In</th>
                  <th className="px-4 py-3.5">Registered</th>
                  <th className="px-4 py-3.5 text-right">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-[#E8E1D7]/70">
                {filteredParticipants.map((person) => (
                  <tr
                    key={person.id}
                    className="transition-colors hover:bg-[#F8F5EE]/50"
                  >
                    <td className="px-4 py-3.5 font-mono text-xs font-bold text-[#702832]">
                      {person.passCode}
                    </td>

                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-2.5">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#702832]/10 text-xs font-bold text-[#702832]">
                          {person.fullName.charAt(0).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <p className="truncate font-semibold text-[#292524]">
                              {person.fullName}
                            </p>
                            {(person.plusOneCount ?? 0) > 0 && (
                              <span className="rounded bg-[#F5D7B9] px-1.5 py-0.5 text-[10px] font-bold text-[#702832]">
                                +{person.plusOneCount}
                              </span>
                            )}
                          </div>
                          <p className="truncate text-xs text-[#78716C]">
                            {person.email}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="px-4 py-3.5">
                      <select
                        aria-label={`Category for ${person.fullName}`}
                        value={person.category}
                        onChange={(e) =>
                          onUpdateCategory(
                            person,
                            e.target.value as GuestCategory
                          )
                        }
                        className="rounded-lg border border-[#E8E1D7] bg-white px-2.5 py-1 text-xs font-medium text-[#292524] focus:border-[#702832] focus:outline-none"
                      >
                        {CATEGORIES.map((cat) => (
                          <option key={cat} value={cat}>
                            {cat}
                          </option>
                        ))}
                      </select>
                    </td>

                    <td className="px-4 py-3.5">
                      <select
                        aria-label={`RSVP status for ${person.fullName}`}
                        value={person.rsvpStatus}
                        onChange={(e) =>
                          onUpdateRsvp(person, e.target.value as RsvpStatus)
                        }
                        className={`rounded-full border px-2.5 py-1 text-xs font-semibold focus:outline-none ${
                          RSVP_BADGE_STYLES[person.rsvpStatus]
                        }`}
                      >
                        {(Object.keys(RSVP_LABELS) as RsvpStatus[]).map(
                          (status) => (
                            <option key={status} value={status}>
                              {RSVP_LABELS[status]}
                            </option>
                          )
                        )}
                      </select>
                    </td>

                    <td className="px-4 py-3.5">
                      {person.attended ? (
                        <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Checked In
                        </span>
                      ) : (
                        <span className="inline-flex rounded-full bg-stone-100 px-2.5 py-0.5 text-xs font-medium text-stone-600">
                          Not Checked In
                        </span>
                      )}
                    </td>

                    <td className="px-4 py-3.5 text-xs text-[#78716C]">
                      {formatShortDate(person.registeredAt)}
                    </td>

                    <td className="px-4 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setInspected(person)}
                          title="View details & custom form answers"
                          className="inline-flex items-center gap-1 rounded-lg border border-[#E8E1D7] px-2.5 py-1 text-xs font-medium text-[#702832] transition hover:border-[#B69252] hover:bg-[#F8F5EE]"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          Details
                        </button>

                        {person.source !== "api" && (
                          <button
                            type="button"
                            onClick={() => onRemoveGuest(person.id)}
                            title="Remove guest entry"
                            className="rounded-lg border border-transparent p-1.5 text-[#78716C] transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add VIP / Guest Modal */}
      {showAddModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setShowAddModal(false);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="add-guest-title"
            className="w-full max-w-lg rounded-2xl border border-[#E8E1D7] bg-white p-6 shadow-2xl"
          >
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#B69252]">
                  {eventTitle}
                </p>
                <h3
                  id="add-guest-title"
                  className="mt-1 font-serif text-xl font-bold text-[#702832]"
                >
                  Add VIP / Invited Guest
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                aria-label="Close"
                className="rounded-full p-1.5 text-[#78716C] hover:bg-[#F8F5EE]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleAddSubmit} className="mt-5 space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#292524]">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g., Sita Maharjan"
                    className="w-full rounded-xl border border-[#E8E1D7] bg-[#F8F5EE] px-3 py-2 text-sm focus:border-[#702832] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#292524]">
                    Email Address *
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="guest@example.com"
                    className="w-full rounded-xl border border-[#E8E1D7] bg-[#F8F5EE] px-3 py-2 text-sm focus:border-[#702832] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#292524]">
                    Category
                  </label>
                  <select
                    value={category}
                    onChange={(e) =>
                      setCategory(e.target.value as GuestCategory)
                    }
                    className="w-full rounded-xl border border-[#E8E1D7] bg-[#F8F5EE] px-3 py-2 text-sm focus:border-[#702832] focus:outline-none"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#292524]">
                    RSVP Status
                  </label>
                  <select
                    value={rsvpStatus}
                    onChange={(e) =>
                      setRsvpStatus(e.target.value as RsvpStatus)
                    }
                    className="w-full rounded-xl border border-[#E8E1D7] bg-[#F8F5EE] px-3 py-2 text-sm focus:border-[#702832] focus:outline-none"
                  >
                    {(Object.keys(RSVP_LABELS) as RsvpStatus[]).map((s) => (
                      <option key={s} value={s}>
                        {RSVP_LABELS[s]}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#292524]">
                    Plus-Ones
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={5}
                    value={plusOneCount}
                    onChange={(e) => setPlusOneCount(e.target.value)}
                    className="w-full rounded-xl border border-[#E8E1D7] bg-[#F8F5EE] px-3 py-2 text-sm focus:border-[#702832] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#292524]">
                    Phone (optional)
                  </label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+977 98XXXXXXXX"
                    className="w-full rounded-xl border border-[#E8E1D7] bg-[#F8F5EE] px-3 py-2 text-sm focus:border-[#702832] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#292524]">
                    Dietary / Seating Preference
                  </label>
                  <input
                    type="text"
                    value={dietary}
                    onChange={(e) => setDietary(e.target.value)}
                    placeholder="Vegetarian, Front Row, etc."
                    className="w-full rounded-xl border border-[#E8E1D7] bg-[#F8F5EE] px-3 py-2 text-sm focus:border-[#702832] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#292524]">
                  Organizer Notes
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Hospitality notes, escort contact, special arrangements..."
                  className="w-full resize-none rounded-xl border border-[#E8E1D7] bg-[#F8F5EE] px-3 py-2 text-sm focus:border-[#702832] focus:outline-none"
                />
              </div>

              {formError && (
                <p className="text-xs font-semibold text-rose-700">
                  {formError}
                </p>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="rounded-xl border border-[#E8E1D7] px-4 py-2 text-xs font-semibold text-[#78716C] hover:bg-[#F8F5EE]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#702832] px-5 py-2 text-xs font-semibold text-white hover:bg-[#5C1E26]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add to Guest List
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Participant Details & Custom Form Response Modal */}
      {inspected && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setInspected(null);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            className="w-full max-w-lg rounded-2xl border border-[#E8E1D7] bg-white p-6 shadow-2xl"
          >
            <div className="flex items-start justify-between border-b border-[#E8E1D7] pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="rounded bg-[#702832]/10 px-2 py-0.5 font-mono text-xs font-bold text-[#702832]">
                    {inspected.passCode}
                  </span>
                  <span
                    className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${
                      RSVP_BADGE_STYLES[inspected.rsvpStatus]
                    }`}
                  >
                    {RSVP_LABELS[inspected.rsvpStatus]}
                  </span>
                </div>
                <h3 className="mt-2 font-serif text-xl font-bold text-[#292524]">
                  {inspected.fullName}
                </h3>
                <p className="flex items-center gap-1.5 text-xs text-[#78716C]">
                  <Mail className="h-3.5 w-3.5" />
                  {inspected.email}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setInspected(null)}
                aria-label="Close"
                className="rounded-full p-1.5 text-[#78716C] hover:bg-[#F8F5EE]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3 rounded-xl bg-[#F8F5EE] p-3.5">
                <div>
                  <p className="text-[#78716C]">Category</p>
                  <p className="font-semibold text-[#292524]">
                    {inspected.category}
                  </p>
                </div>
                <div>
                  <p className="text-[#78716C]">Phone</p>
                  <p className="font-semibold text-[#292524]">
                    {inspected.phone || "Not provided"}
                  </p>
                </div>
                <div>
                  <p className="text-[#78716C]">Dietary / Accessibility</p>
                  <p className="font-semibold text-[#292524]">
                    {inspected.dietary || "None specified"}
                  </p>
                </div>
                <div>
                  <p className="text-[#78716C]">Plus-One Guests</p>
                  <p className="font-semibold text-[#292524]">
                    {inspected.plusOneCount
                      ? `${inspected.plusOneCount}${
                          inspected.plusOneName
                            ? ` (${inspected.plusOneName})`
                            : ""
                        }`
                      : "None"}
                  </p>
                </div>
              </div>

              {inspected.notes && (
                <div className="rounded-xl border border-[#E8E1D7] p-3.5">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#78716C]">
                    Participant / Organizer Notes
                  </p>
                  <p className="mt-1 text-[#292524]">{inspected.notes}</p>
                </div>
              )}

              {/* Custom Form Answers */}
              <div className="rounded-xl border border-[#E8E1D7] p-3.5">
                <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#702832]">
                  <Sparkles className="h-3.5 w-3.5 text-[#B69252]" />
                  Custom Registration Form Responses
                </div>

                {inspected.customAnswers &&
                Object.keys(inspected.customAnswers).length > 0 ? (
                  <dl className="mt-2.5 space-y-2">
                    {Object.entries(inspected.customAnswers).map(
                      ([fieldId, val]) => {
                        const fieldDef = customFields.find(
                          (f) => f.id === fieldId
                        );
                        return (
                          <div
                            key={fieldId}
                            className="flex items-start justify-between gap-4 border-t border-[#E8E1D7]/60 pt-2 first:border-t-0 first:pt-0"
                          >
                            <dt className="text-[#78716C]">
                              {fieldDef?.label ?? fieldId}
                            </dt>
                            <dd className="font-semibold text-[#292524] text-right">
                              {typeof val === "boolean"
                                ? val
                                  ? "Yes"
                                  : "No"
                                : val || "—"}
                            </dd>
                          </div>
                        );
                      }
                    )}
                  </dl>
                ) : (
                  <p className="mt-1.5 text-[#78716C]">
                    No custom form responses recorded for this registration.
                  </p>
                )}
              </div>
            </div>

            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={() => setInspected(null)}
                className="rounded-xl bg-[#702832] px-4 py-2 text-xs font-semibold text-white hover:bg-[#5C1E26]"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
