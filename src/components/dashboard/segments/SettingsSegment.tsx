"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { CheckCircle2, Settings } from "lucide-react";
import {
  getOrganizationSettings,
  getSocialAccounts,
  updateOrganizationSettings,
} from "@/lib/contentStore";
import type {
  OrganizationSettings,
  SocialChannelAccount,
} from "@/types/content-promotion";

export function SettingsSegment() {
  const [settings, setSettings] = useState<OrganizationSettings | null>(null);
  const [accounts, setAccounts] = useState<SocialChannelAccount[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const [name, setName] = useState("");
  const [timezone, setTimezone] = useState("Asia/Kathmandu");
  const [contactEmail, setContactEmail] = useState("");

  const loadSettings = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [cfg, accs] = await Promise.all([
        getOrganizationSettings(),
        getSocialAccounts(),
      ]);
      setSettings(cfg);
      setAccounts(accs);
      if (cfg) {
        setName(cfg.name);
        setTimezone(cfg.timezone || "Asia/Kathmandu");
        setContactEmail(cfg.contactEmail || "");
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not load organization settings."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSettings();
  }, [loadSettings]);

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const updated = await updateOrganizationSettings({
        name,
        timezone,
        contactEmail,
      });
      setSettings(updated);
      setToast("Organization settings saved!");
      setTimeout(() => setToast(null), 3200);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to update settings."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2 rounded-xl bg-[#702832] px-4 py-3 text-sm font-semibold text-white shadow-xl">
          <CheckCircle2 className="h-4 w-4 text-[#F5D7B9]" />
          <span>{toast}</span>
        </div>
      )}

      <div className="rounded-2xl border border-[#E8E1D7] bg-white p-6 shadow-xs">
        <div className="flex items-center gap-2.5">
          <Settings className="h-5 w-5 text-[#702832]" />
          <h1 className="font-serif text-2xl font-bold text-[#702832]">
            Organization Settings &amp; Integrations
          </h1>
        </div>
        <p className="mt-1 text-xs sm:text-sm text-[#78716C]">
          Manage organization profile details and inspect real Meta Graph API integration states.
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-2xl border border-rose-200 bg-rose-50 px-5 py-3 text-xs text-rose-700"
        >
          {error}
        </div>
      )}

      {loading ? (
        <div className="rounded-2xl border border-[#E8E1D7] bg-white p-10 text-center text-sm text-[#78716C]">
          Loading settings...
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <form
            onSubmit={handleSave}
            className="space-y-4 rounded-2xl border border-[#E8E1D7] bg-white p-6 shadow-xs lg:col-span-7"
          >
            <h2 className="font-serif text-lg font-bold text-[#702832]">
              Organization Profile
            </h2>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#292524]">
                Organization Name *
              </label>
              <input
                type="text"
                required
                minLength={2}
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-xl border border-[#E8E1D7] bg-[#F8F5EE] px-3.5 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#292524]">
                Contact Email
              </label>
              <input
                type="email"
                value={contactEmail}
                onChange={(e) => setContactEmail(e.target.value)}
                className="w-full rounded-xl border border-[#E8E1D7] bg-[#F8F5EE] px-3.5 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#292524]">
                Timezone
              </label>
              <input
                type="text"
                value={timezone}
                onChange={(e) => setTimezone(e.target.value)}
                className="w-full rounded-xl border border-[#E8E1D7] bg-[#F8F5EE] px-3.5 py-2 text-sm"
              />
            </div>
            {settings?.slug && (
              <p className="text-xs text-[#78716C]">
                Workspace slug: <code>{settings.slug}</code>
              </p>
            )}
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-[#702832] px-5 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-[#5C1E26] disabled:opacity-50"
            >
              {saving ? "Saving..." : "Save Organization Settings"}
            </button>
          </form>

          <div className="space-y-4 rounded-2xl border border-[#E8E1D7] bg-white p-6 shadow-xs lg:col-span-5">
            <h2 className="font-serif text-lg font-bold text-[#702832]">
              Connected Meta Accounts
            </h2>
            <div className="space-y-3">
              {accounts.map((acc) => (
                <div
                  key={acc.platform}
                  className="rounded-xl border border-[#E8E1D7] bg-[#F8F5EE]/50 p-4"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold capitalize text-[#292524]">
                      {acc.platform}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        acc.connected
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-stone-100 text-stone-600"
                      }`}
                    >
                      {acc.status.replace(/_/g, " ")}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-[#78716C]">
                    {acc.connected
                      ? acc.accountName || acc.externalAccountId
                      : acc.syncError || "Not connected"}
                  </p>
                </div>
              ))}
            </div>
            <Link
              href="/admin/post-scheduling"
              className="inline-flex rounded-xl border border-[#702832]/30 px-4 py-2 text-xs font-semibold text-[#702832] hover:bg-[#702832] hover:text-white"
            >
              Manage Meta Connections →
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
