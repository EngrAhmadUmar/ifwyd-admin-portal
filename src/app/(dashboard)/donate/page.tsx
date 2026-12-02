"use client";

import { ApiStatusNote } from "@/components/ui/ApiStatusNote";
import type { DataSource } from "@/lib/api/fallback";
import { SettingsField, SettingsTextArea } from "@/components/settings/SettingsField";
import { SettingsToggleRow } from "@/components/settings/SettingsToggle";
import { fetchDonateSettings, saveDonateSettings } from "@/lib/api/donate";
import { getDefaultDonateSettings, type DonateSettings } from "@/lib/donate-data";
import { useCallback, useEffect, useState } from "react";

export default function DonatePage() {
  const [settings, setSettings] = useState<DonateSettings>(getDefaultDonateSettings);
  const [amountsInput, setAmountsInput] = useState(getDefaultDonateSettings().suggestedAmounts.join(", "));
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [source, setSource] = useState<DataSource | null>(null);
  const [loadError, setLoadError] = useState<string | undefined>();
  const [actionError, setActionError] = useState<string | null>(null);
  const [saveSuccess, setSaveSuccess] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const result = await fetchDonateSettings();
    setSettings(result.settings);
    setAmountsInput(result.settings.suggestedAmounts.join(", "));
    setSource(result.source);
    setLoadError(result.error);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  function update<K extends keyof DonateSettings>(key: K, value: DonateSettings[K]) {
    setSaveSuccess(false);
    setSettings((current) => ({ ...current, [key]: value }));
  }

  async function handleSave() {
    setActionError(null);
    setSaveSuccess(false);
    setSaving(true);

    // Amounts may use thousands separators ("5,000"), so a bare comma can't be the
    // separator: split on comma-plus-space, semicolons, newlines or spaces instead.
    const suggestedAmounts = amountsInput
      .split(/,\s+|[;\n]|\s+/)
      .map((value) => value.trim().replace(/,$/, ""))
      .filter(Boolean);
    const next = { ...settings, suggestedAmounts };

    if (source !== "mock") {
      try {
        const result = await saveDonateSettings(next);
        setSettings(result.settings);
        setAmountsInput(result.settings.suggestedAmounts.join(", "));
        setSaveSuccess(true);
      } catch (error) {
        setActionError(error instanceof Error ? error.message : "Save failed");
      }
    } else {
      setSettings(next);
      setSaveSuccess(true);
    }

    setSaving(false);
  }

  return (
    <div className="flex mt-3 h-full min-h-0 flex-col overflow-hidden">
      <div className="flex shrink-0 items-start justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-semibold text-neutral-900">Donate Settings</h1>
          <p className="mt-1 text-[15px] font-normal text-neutral-900">
            Manage the bank details and donation options shown on the Donate page.
          </p>
        </div>
        <ApiStatusNote source={source} error={loadError} className="max-w-[220px] shrink-0 text-right text-[10px] font-light text-neutral-500" />
      </div>

      {actionError && <p className="mt-2 text-[12px] font-medium text-red-600">{actionError}</p>}
      {saveSuccess && <p className="mt-2 text-[12px] font-medium text-[#2E7D32]">Donate settings saved successfully.</p>}

      <div className="mt-6 min-h-0 flex-1 overflow-y-auto rounded-[10px] border border-neutral-200/80 bg-white shadow-sm">
        {loading ? (
          <p className="py-16 text-center text-[13px] text-neutral-400">Loading donate settings...</p>
        ) : (
          <div className="px-6 py-6">
            <section className="border-b border-neutral-200/80 pb-6 pt-2">
              <h2 className="mb-2 text-[15px] font-semibold text-neutral-900">Bank details</h2>
              <p className="mb-4 max-w-[640px] text-[12px] text-neutral-500">
                Shown to donors on the Donate page once all three are filled in and “Accept bank transfer” is on.
                <strong className="font-semibold text-neutral-700"> Double-check the account number</strong> — donors
                will send money to exactly what is entered here.
              </p>
              <div className="grid grid-cols-2 gap-x-6 gap-y-5">
                <SettingsField label="Bank Name" value={settings.bankName} onChange={(v) => update("bankName", v)} />
                <SettingsField label="Account Name" value={settings.accountName} onChange={(v) => update("accountName", v)} />
                <SettingsField label="Account Number" value={settings.accountNumber} onChange={(v) => update("accountNumber", v)} />
                <SettingsField
                  label="Currency Symbol (not shown on the website yet)"
                  value={settings.currency}
                  onChange={(v) => update("currency", v)}
                />
              </div>
            </section>

            <section className="border-b border-neutral-200/80 py-6">
              <h2 className="mb-2 text-[15px] font-semibold text-neutral-900">Donate page copy</h2>
              <p className="mb-4 max-w-[640px] text-[12px] text-neutral-500">
                Suggested amounts are in Naira, up to six; they become the amount buttons on the Donate page, and the
                first three also appear on the homepage appeal. The intro text is the paragraph under the Donate
                page headline. Changes appear within about a minute.
              </p>
              <div className="grid grid-cols-2 gap-x-6 gap-y-5">
                <SettingsField
                  label="Suggested amounts (separate with a comma and a space)"
                  value={amountsInput}
                  onChange={setAmountsInput}
                  placeholder="5,000, 10,000, 25,000"
                />
                <SettingsTextArea label="Intro text" value={settings.introText} onChange={(v) => update("introText", v)} />
              </div>
            </section>

            <section className="py-6">
              <h2 className="mb-2 text-[15px] font-semibold text-neutral-900">Payment options</h2>
              <div>
                <SettingsToggleRow
                  label="Accept online payments"
                  description="Not used yet — the website has no card payment provider; donors pledge by email."
                  checked={settings.acceptOnlinePayments}
                  onChange={(v) => update("acceptOnlinePayments", v)}
                />
                <SettingsToggleRow
                  label="Accept bank transfer"
                  description="On (with all bank details filled in): the Donate page shows your bank details."
                  checked={settings.acceptBankTransfer}
                  onChange={(v) => update("acceptBankTransfer", v)}
                />
              </div>
            </section>

            <div className="mt-4 flex justify-end border-t border-neutral-200/80 pt-6">
              <button
                type="button"
                onClick={handleSave}
                // After a failed load the form holds placeholder defaults — never save those over the real values.
                disabled={saving || source === "error"}
                className="h-[52px] rounded-full bg-black px-8 text-[15px] font-medium text-white transition-colors hover:bg-neutral-900 disabled:opacity-60"
              >
                {saving ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
