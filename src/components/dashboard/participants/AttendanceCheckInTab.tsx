"use client";

import { useMemo, useState, type FormEvent } from "react";
import {
  CheckCircle2,
  Clock,
  Download,
  QrCode,
  RotateCcw,
  Search,
  UserCheck,
} from "lucide-react";
import type { UnifiedParticipant } from "@/types/participant-management";

interface AttendanceCheckInTabProps {
  eventTitle: string;
  participants: UnifiedParticipant[];
  updatingId: string | null;
  onToggleCheckIn: (
    participant: UnifiedParticipant,
    attended: boolean
  ) => Promise<void> | void;
  onNotify: (msg: string) => void;
}

function formatCheckInTime(value: string | null): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString("en-NP", {
    dateStyle: "short",
    timeStyle: "short",
  });
}

export function AttendanceCheckInTab({
  eventTitle,
  participants,
  updatingId,
  onToggleCheckIn,
  onNotify,
}: AttendanceCheckInTabProps) {
  const [expressInput, setExpressInput] = useState("");
  const [expressFeedback, setExpressFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [filterMode, setFilterMode] = useState<
    "ALL" | "CHECKED_IN" | "PENDING"
  >("ALL");
  const [searchQuery, setSearchQuery] = useState("");

  const activeRoster = useMemo(
    () => participants.filter((p) => p.rsvpStatus !== "DECLINED"),
    [participants]
  );

  const checkedInCount = useMemo(
    () => activeRoster.filter((p) => p.attended).length,
    [activeRoster]
  );

  const attendanceRate =
    activeRoster.length > 0
      ? Math.round((checkedInCount / activeRoster.length) * 100)
      : 0;

  const filteredList = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return activeRoster.filter((p) => {
      if (filterMode === "CHECKED_IN" && !p.attended) return false;
      if (filterMode === "PENDING" && p.attended) return false;
      if (!q) return true;
      return (
        p.fullName.toLowerCase().includes(q) ||
        p.email.toLowerCase().includes(q) ||
        p.passCode.toLowerCase().includes(q)
      );
    });
  }, [activeRoster, filterMode, searchQuery]);

  async function handleExpressCheckIn(e: FormEvent) {
    e.preventDefault();
    const q = expressInput.trim().toLowerCase();
    if (!q) return;

    const match = activeRoster.find(
      (p) =>
        p.passCode.toLowerCase() === q ||
        p.email.toLowerCase() === q ||
        p.fullName.toLowerCase() === q
    );

    if (!match) {
      setExpressFeedback({
        type: "error",
        text: `No participant found matching "${expressInput.trim()}".`,
      });
      return;
    }

    if (match.attended) {
      setExpressFeedback({
        type: "success",
        text: `${match.fullName} (${match.passCode}) is already checked in.`,
      });
      return;
    }

    await onToggleCheckIn(match, true);
    setExpressFeedback({
      type: "success",
      text: `Checked in ${match.fullName} (${match.passCode})!`,
    });
    setExpressInput("");
  }

  function handleExportAttendance() {
    const headers = [
      "Pass Code",
      "Full Name",
      "Email",
      "Category",
      "Attended",
      "Checked In At",
    ];
    const rows = activeRoster.map((p) => [
      p.passCode,
      p.fullName,
      p.email,
      p.category,
      p.attended ? "Checked In" : "Absent / Pending",
      p.attendedAt ?? "",
    ]);
    const csv = [headers, ...rows]
      .map((line) =>
        line.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(",")
      )
      .join("\n");

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${eventTitle
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")}-attendance.csv`;
    link.click();
    URL.revokeObjectURL(url);
    onNotify("Attendance report exported as CSV.");
  }

  return (
    <div className="space-y-6">
      {/* Live Attendance Progress Card */}
      <div className="rounded-2xl border border-[#E8E1D7] bg-white p-6 shadow-xs">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#B69252]">
              Live Gate & Check-In Tracker
            </p>
            <h2 className="mt-1 font-serif text-xl font-bold text-[#702832]">
              {checkedInCount} of {activeRoster.length} Guests Checked In
            </h2>
          </div>

          <div className="flex items-center gap-4">
            <div className="text-right">
              <p className="text-xs text-[#78716C]">Attendance Rate</p>
              <p className="font-serif text-2xl font-extrabold text-emerald-700">
                {attendanceRate}%
              </p>
            </div>
            <button
              type="button"
              onClick={handleExportAttendance}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E8E1D7] bg-[#F8F5EE] px-3.5 py-2 text-xs font-semibold text-[#702832] transition hover:border-[#B69252] hover:bg-[#F5D7B9]/40"
            >
              <Download className="h-3.5 w-3.5" />
              Export Attendance
            </button>
          </div>
        </div>

        <div className="mt-4 h-3 w-full overflow-hidden rounded-full bg-[#F5F1EC]">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#B69252] to-emerald-600 transition-all duration-500"
            style={{ width: `${attendanceRate}%` }}
          />
        </div>

        {/* Express Gate Check-In Input */}
        <form
          onSubmit={handleExpressCheckIn}
          className="mt-5 flex flex-col gap-2.5 rounded-xl border border-[#B69252]/35 bg-[#F8F5EE] p-4 sm:flex-row sm:items-center"
        >
          <div className="flex items-center gap-2 text-xs font-bold text-[#702832] shrink-0">
            <QrCode className="h-4 w-4 text-[#B69252]" />
            Express Check-In:
          </div>

          <input
            type="text"
            value={expressInput}
            onChange={(e) => {
              setExpressInput(e.target.value);
              if (expressFeedback) setExpressFeedback(null);
            }}
            placeholder="Scan/enter Pass Code (e.g. EVT-...) or exact guest email..."
            className="flex-1 rounded-lg border border-[#E8E1D7] bg-white px-3.5 py-2 text-xs sm:text-sm text-[#292524] focus:border-[#702832] focus:outline-none"
          />

          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#702832] px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-[#5C1E26]"
          >
            <UserCheck className="h-4 w-4" />
            Check In Now
          </button>
        </form>

        {expressFeedback && (
          <p
            role="status"
            className={`mt-2.5 text-xs font-semibold ${
              expressFeedback.type === "success"
                ? "text-emerald-700"
                : "text-rose-700"
            }`}
          >
            {expressFeedback.text}
          </p>
        )}
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-[#E8E1D7] bg-white p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-[#E8E1D7] bg-[#F8F5EE] p-1 text-xs font-semibold">
          {[
            { id: "ALL", label: `All (${activeRoster.length})` },
            { id: "PENDING", label: `Awaiting Arrival (${activeRoster.length - checkedInCount})` },
            { id: "CHECKED_IN", label: `Checked In (${checkedInCount})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() =>
                setFilterMode(tab.id as "ALL" | "CHECKED_IN" | "PENDING")
              }
              className={`rounded-lg px-3 py-1.5 transition ${
                filterMode === tab.id
                  ? "bg-[#702832] text-white shadow-xs"
                  : "text-[#78716C] hover:text-[#292524]"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#78716C]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter roster..."
            className="w-full rounded-xl border border-[#E8E1D7] bg-[#F8F5EE] py-2 pl-9 pr-3 text-xs text-[#292524] focus:border-[#702832] focus:outline-none"
          />
        </div>
      </div>

      {/* Check-In Roster */}
      <div className="overflow-hidden rounded-2xl border border-[#E8E1D7] bg-white shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="border-b border-[#E8E1D7] bg-[#F8F5EE] text-[11px] font-bold uppercase tracking-wider text-[#78716C]">
              <tr>
                <th className="px-4 py-3.5">Pass Code</th>
                <th className="px-4 py-3.5">Attendee</th>
                <th className="px-4 py-3.5">Role / Category</th>
                <th className="px-4 py-3.5">Check-In Time</th>
                <th className="px-4 py-3.5 text-right">Gate Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E8E1D7]/70">
              {filteredList.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="px-4 py-10 text-center text-xs text-[#78716C]"
                  >
                    No attendees match the selected check-in filter.
                  </td>
                </tr>
              ) : (
                filteredList.map((person) => {
                  const isBusy = updatingId === person.id;
                  return (
                    <tr
                      key={person.id}
                      className={`transition-colors ${
                        person.attended
                          ? "bg-emerald-50/25"
                          : "hover:bg-[#F8F5EE]/50"
                      }`}
                    >
                      <td className="px-4 py-3.5 font-mono text-xs font-bold text-[#702832]">
                        {person.passCode}
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="font-semibold text-[#292524]">
                          {person.fullName}
                        </p>
                        <p className="text-xs text-[#78716C]">{person.email}</p>
                      </td>
                      <td className="px-4 py-3.5">
                        <span className="rounded-md border border-[#E8E1D7] bg-[#F8F5EE] px-2 py-0.5 text-xs font-medium text-[#702832]">
                          {person.category}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-[#78716C]">
                        {person.attended ? (
                          <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            {formatCheckInTime(person.attendedAt)}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[#78716C]">
                            <Clock className="h-3.5 w-3.5" />
                            Pending arrival
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        {person.attended ? (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => onToggleCheckIn(person, false)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E8E1D7] bg-white px-3 py-1.5 text-xs font-semibold text-[#78716C] transition hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700 disabled:opacity-50"
                          >
                            <RotateCcw className="h-3.5 w-3.5" />
                            {isBusy ? "Saving..." : "Undo Check-In"}
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => onToggleCheckIn(person, true)}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-[#702832] px-3.5 py-1.5 text-xs font-semibold text-white shadow-xs transition hover:bg-[#5C1E26] disabled:opacity-50"
                          >
                            <UserCheck className="h-3.5 w-3.5" />
                            {isBusy ? "Saving..." : "Check In"}
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
