"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { CheckCircle2, Plus, Shield, Users } from "lucide-react";
import { useAuth } from "@/components/auth/AuthContext";
import {
  createOrganizationUser,
  getOrganizationUsers,
  updateOrganizationUserRole,
  updateOrganizationUserStatus,
} from "@/lib/users";
import { isOrganizationOwner } from "@/lib/roles";
import type { OrganizationRole, User, UserStatus } from "@/lib/types";

const ROLE_LABELS: Record<OrganizationRole, string> = {
  EMPLOYEE: "Employee",
  ADMIN: "Admin",
};

export function UserManagementSegment() {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showAdd, setShowAdd] = useState(false);

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<OrganizationRole>("EMPLOYEE");
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 3200);
  }

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setUsers(await getOrganizationUsers());
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not load organization users."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  async function handleAddUser(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const created = await createOrganizationUser({
        fullName,
        email,
        password,
        role,
      });
      setUsers((prev) => [created, ...prev]);
      setFullName("");
      setEmail("");
      setPassword("");
      setShowAdd(false);
      showToast(`Added ${created.fullName} to your organization.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create user.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleRoleChange(userId: string, nextRole: OrganizationRole) {
    setError(null);
    try {
      const updated = await updateOrganizationUserRole(userId, nextRole);
      setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
      showToast(`Updated ${updated.fullName}'s role to ${nextRole}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update role.");
    }
  }

  async function handleStatusChange(userId: string, nextStatus: UserStatus) {
    setError(null);
    try {
      const updated = await updateOrganizationUserStatus(userId, nextStatus);
      setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
      showToast(`Updated ${updated.fullName}'s status to ${nextStatus}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update status.");
    }
  }

  const adminCount = users.filter((u) => u.role === "ADMIN").length;
  const activeCount = users.filter((u) => u.status === "ACTIVE").length;

  // Mirrors the API: only the owner manages admins; nobody manages the owner or themselves.
  const viewerIsOwner = isOrganizationOwner(currentUser);
  function canManage(member: User): boolean {
    if (member.id === currentUser?.id || member.isOwner) return false;
    return member.role !== "ADMIN" || viewerIsOwner;
  }

  return (
    <div className="space-y-6">
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2 rounded-xl bg-[#702832] px-4 py-3 text-sm font-semibold text-white shadow-xl">
          <CheckCircle2 className="h-4 w-4 text-[#F5D7B9]" />
          <span>{toast}</span>
        </div>
      )}

      <div className="flex flex-col gap-4 rounded-2xl border border-[#E8E1D7] bg-white p-6 shadow-xs sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-serif text-2xl font-bold text-[#702832]">
            Organization Team &amp; User Management
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-[#78716C]">
            Manage roles and account access exclusively within{" "}
            {currentUser?.organizationName || "your organization"}.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowAdd((prev) => !prev)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#702832] px-4 py-2 text-xs sm:text-sm font-semibold text-white shadow-xs hover:bg-[#5C1E26] self-start sm:self-auto"
        >
          <Plus className="h-4 w-4" />
          {showAdd ? "Close Form" : "Add Team Member"}
        </button>
      </div>

      {/* Real Database Counts */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-[#E8E1D7] bg-white p-5 shadow-xs">
          <span className="text-xs font-bold uppercase tracking-wider text-[#78716C]">
            Organization Accounts
          </span>
          <p className="mt-2 font-serif text-2xl font-bold text-[#292524]">
            {users.length}
          </p>
        </div>
        <div className="rounded-2xl border border-[#E8E1D7] bg-white p-5 shadow-xs">
          <span className="text-xs font-bold uppercase tracking-wider text-[#78716C]">
            Admins &amp; Organizers
          </span>
          <p className="mt-2 font-serif text-2xl font-bold text-[#702832]">
            {adminCount}
          </p>
        </div>
        <div className="rounded-2xl border border-[#E8E1D7] bg-white p-5 shadow-xs">
          <span className="text-xs font-bold uppercase tracking-wider text-[#78716C]">
            Active Accounts
          </span>
          <p className="mt-2 font-serif text-2xl font-bold text-emerald-700">
            {activeCount}
          </p>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-2xl border border-rose-200 bg-rose-50 px-5 py-3 text-xs text-rose-700"
        >
          {error}
        </div>
      )}

      {showAdd && (
        <form
          onSubmit={handleAddUser}
          className="grid gap-4 rounded-2xl border border-[#B69252]/40 bg-white p-6 shadow-xs sm:grid-cols-2 lg:grid-cols-4"
        >
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#292524]">
              Full Name *
            </label>
            <input
              type="text"
              required
              minLength={2}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full rounded-xl border border-[#E8E1D7] bg-[#F8F5EE] px-3 py-2 text-xs sm:text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#292524]">
              Email *
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-xl border border-[#E8E1D7] bg-[#F8F5EE] px-3 py-2 text-xs sm:text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#292524]">
              Temporary Password *
            </label>
            <input
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-xl border border-[#E8E1D7] bg-[#F8F5EE] px-3 py-2 text-xs sm:text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#292524]">
              Role
            </label>
            <div className="flex gap-2">
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as OrganizationRole)}
                className="flex-1 rounded-xl border border-[#E8E1D7] bg-[#F8F5EE] px-3 py-2 text-xs font-semibold"
              >
                <option value="EMPLOYEE">{ROLE_LABELS.EMPLOYEE}</option>
                {viewerIsOwner && <option value="ADMIN">{ROLE_LABELS.ADMIN}</option>}
              </select>
              <button
                type="submit"
                disabled={submitting}
                className="rounded-xl bg-[#702832] px-4 py-2 text-xs font-semibold text-white hover:bg-[#5C1E26] disabled:opacity-50"
              >
                {submitting ? "Adding..." : "Save"}
              </button>
            </div>
          </div>
        </form>
      )}

      <div className="overflow-hidden rounded-2xl border border-[#E8E1D7] bg-white shadow-xs">
        {loading ? (
          <div className="p-10 text-center text-sm text-[#78716C]">
            Loading organization directory...
          </div>
        ) : users.length === 0 ? (
          <div className="p-10 text-center">
            <Users className="mx-auto h-10 w-10 text-[#B69252]" />
            <p className="mt-2 font-serif text-base font-bold text-[#702832]">
              No team members added yet
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="border-b border-[#E8E1D7] bg-[#F8F5EE] text-[11px] font-bold uppercase tracking-wider text-[#78716C]">
                <tr>
                  <th className="px-5 py-3.5">Member</th>
                  <th className="px-5 py-3.5">Email</th>
                  <th className="px-5 py-3.5">Role</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E8E1D7]/70">
                {users.map((u) => {
                  const isSelf = currentUser?.id === u.id;
                  return (
                    <tr key={u.id} className="hover:bg-[#F8F5EE]/40">
                      <td className="px-5 py-3.5 font-semibold text-[#292524]">
                        {u.fullName}
                        {isSelf && (
                          <span className="ml-2 rounded bg-[#F5D7B9] px-1.5 py-0.5 text-[10px] font-bold text-[#702832]">
                            You
                          </span>
                        )}
                        {u.isOwner && (
                          <span className="ml-2 rounded bg-[#702832] px-1.5 py-0.5 text-[10px] font-bold text-white">
                            Owner
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-3.5 text-[#78716C]">{u.email}</td>
                      <td className="px-5 py-3.5">
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#F8F5EE] px-2.5 py-0.5 text-xs font-semibold text-[#702832]">
                          <Shield className="h-3 w-3 text-[#B69252]" aria-hidden="true" />
                          {ROLE_LABELS[u.role as OrganizationRole] ?? u.role}
                        </span>
                      </td>
                      <td className="px-5 py-3.5">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                            u.status === "ACTIVE"
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-rose-50 text-rose-700"
                          }`}
                        >
                          {u.status}
                        </span>
                      </td>
                      <td className="px-5 py-3.5">
                        {!canManage(u) ? (
                          <span className="text-[11px] text-[#78716C]">
                            {isSelf ? "—" : u.isOwner ? "Organization owner" : "Owner only"}
                          </span>
                        ) : (
                          <div className="flex items-center gap-2">
                            {viewerIsOwner && (
                              <select
                                aria-label={`Role for ${u.fullName}`}
                                value={u.role}
                                onChange={(e) =>
                                  handleRoleChange(u.id, e.target.value as OrganizationRole)
                                }
                                className="min-h-11 rounded-lg border border-[#E8E1D7] bg-white px-2 py-1 text-xs font-semibold"
                              >
                                <option value="EMPLOYEE">{ROLE_LABELS.EMPLOYEE}</option>
                                <option value="ADMIN">{ROLE_LABELS.ADMIN}</option>
                              </select>
                            )}
                            <button
                              type="button"
                              onClick={() =>
                                handleStatusChange(
                                  u.id,
                                  u.status === "ACTIVE" ? "SUSPENDED" : "ACTIVE"
                                )
                              }
                              className="min-h-11 rounded-lg border border-[#E8E1D7] px-2.5 py-1 text-xs font-semibold text-[#702832] hover:border-[#702832]"
                            >
                              {u.status === "ACTIVE" ? "Suspend" : "Activate"}
                              <span className="sr-only"> {u.fullName}</span>
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
