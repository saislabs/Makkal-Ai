"use client";

import React, { useEffect, useState } from "react";
import { AdminSidebar } from "@/components/admin/AdminSidebar";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { AdminFooter } from "@/components/admin/AdminFooter";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { CheckCircle2, AlertCircle, ShieldCheck } from "lucide-react";

export default function AdminSettingsPage() {
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [platformName, setPlatformName] = useState("MAKKAL AI – Tamil Nadu Public Service AI Assistant");
  const [taglineEn, setTaglineEn] = useState("Discover. Understand. Access.");
  const [taglineTa, setTaglineTa] = useState("அரசு சேவைகள் இப்போது உங்கள் கையில்!");
  const [verificationAuthority, setVerificationAuthority] = useState("SAISNOVA Technologies Editorial Cell");
  const [defaultHelpline, setDefaultHelpline] = useState("1100");
  const [aiTemperature, setAiTemperature] = useState("0.2");
  const [aiThreshold, setAiThreshold] = useState("0.85");
  const [maxUploadMb, setMaxUploadMb] = useState("10");
  const [maintenanceMode, setMaintenanceMode] = useState(false);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    setErrorMsg(null);
    fetch("/api/admin/settings", { cache: "no-store" })
      .then(async (res) => {
        const json = await res.json();
        if (!res.ok || !json?.success) {
          throw new Error(json?.message || "Failed to load settings");
        }
        return json.data;
      })
      .then((d) => {
        if (!d) return;
        if (d.platform_name) setPlatformName(d.platform_name);
        if (d.tagline_en) setTaglineEn(d.tagline_en);
        if (d.tagline_ta) setTaglineTa(d.tagline_ta);
        if (d.verification_authority) setVerificationAuthority(d.verification_authority);
        if (d.default_helpline) setDefaultHelpline(d.default_helpline);
        if (typeof d.ai_temperature === "number") setAiTemperature(String(d.ai_temperature));
        if (typeof d.ai_grounding_threshold === "number") setAiThreshold(String(d.ai_grounding_threshold));
        if (typeof d.max_upload_size_mb === "number") setMaxUploadMb(String(d.max_upload_size_mb));
        if (typeof d.maintenance_mode === "boolean") setMaintenanceMode(d.maintenance_mode);
      })
      .catch((err: any) => {
        setErrorMsg(err?.message || "Failed to load configuration settings.");
      })
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSaved(false);

    const temp = Number(aiTemperature);
    const thresh = Number(aiThreshold);
    const maxMb = Number(maxUploadMb);

    if (platformName.trim().length < 3 || verificationAuthority.trim().length < 3) {
      setErrorMsg("Platform Name and Verification Authority must each be at least 3 characters.");
      return;
    }
    if (!Number.isFinite(temp) || temp < 0 || temp > 1) {
      setErrorMsg("AI temperature must be between 0.0 and 1.0.");
      return;
    }
    if (!Number.isFinite(thresh) || thresh < 0 || thresh > 1) {
      setErrorMsg("AI grounding threshold must be between 0.0 and 1.0.");
      return;
    }
    if (!Number.isFinite(maxMb) || maxMb < 1 || maxMb > 20) {
      setErrorMsg("Max upload size (MB) must be between 1 and 20.");
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          platform_name: platformName.trim(),
          tagline_en: taglineEn.trim(),
          tagline_ta: taglineTa.trim(),
          verification_authority: verificationAuthority.trim(),
          default_helpline: defaultHelpline.trim(),
          ai_temperature: temp,
          ai_grounding_threshold: thresh,
          max_upload_size_mb: Math.round(maxMb),
          maintenance_mode: maintenanceMode,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json?.success) {
        throw new Error(json?.message || "Could not update platform settings");
      }
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (err: any) {
      setErrorMsg(
        err?.message ||
          "Could not save settings. Modifying system settings requires Super Admin authorization."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex h-screen bg-[#F8FAFC] overflow-hidden">
      <div className="hidden lg:block">
        <AdminSidebar />
      </div>

      {mobileSidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm"
            onClick={() => setMobileSidebarOpen(false)}
          />
          <div className="relative z-10 w-64">
            <AdminSidebar onCloseMobile={() => setMobileSidebarOpen(false)} />
          </div>
        </div>
      )}

      <div className="flex-1 flex flex-col h-full overflow-hidden">
        <AdminHeader
          title="Platform Settings"
          subtitle="Configure civic platform parameters, AI grounding limits, and governance defaults"
          onToggleSidebar={() => setMobileSidebarOpen(true)}
        />
        <main id="main-content" className="flex-1 overflow-y-auto p-4 sm:p-8 space-y-6 max-w-4xl">
          {saved && (
            <div role="status" className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-800 flex items-center space-x-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>Settings saved and logged in audit trail.</span>
            </div>
          )}

          {errorMsg && (
            <div role="alert" className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-bold text-rose-800 flex items-center space-x-2">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handleSave} className="bg-white p-6 sm:p-8 rounded-2xl border border-slate-200 shadow-sm space-y-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="font-extrabold text-base text-slate-900 mb-1">
                  Platform Integrity & AI Settings
                </h2>
                <p className="text-xs text-slate-500">
                  {loading
                    ? "Loading saved configuration..."
                    : "Saving system-wide settings requires SUPER_ADMIN role authorization."}
                </p>
              </div>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-blue-50 text-secondary text-[11px] font-bold shrink-0">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Super Admin Guard</span>
              </span>
            </div>

            {loading ? (
              <div className="space-y-4">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-12 bg-slate-100 rounded-xl animate-pulse" />
                ))}
              </div>
            ) : (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Platform Name</label>
                    <Input value={platformName} onChange={(e) => setPlatformName(e.target.value)} required />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Verification Authority Label</label>
                    <Input value={verificationAuthority} onChange={(e) => setVerificationAuthority(e.target.value)} required />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Tagline (English)</label>
                    <Input value={taglineEn} onChange={(e) => setTaglineEn(e.target.value)} />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Tagline (Tamil)</label>
                    <Input value={taglineTa} onChange={(e) => setTaglineTa(e.target.value)} />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">AI Temperature (0–1)</label>
                    <Input type="number" step="0.05" min="0" max="1" value={aiTemperature} onChange={(e) => setAiTemperature(e.target.value)} />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Grounding Threshold (0–1)</label>
                    <Input type="number" step="0.05" min="0" max="1" value={aiThreshold} onChange={(e) => setAiThreshold(e.target.value)} />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Max Upload Size (MB)</label>
                    <Input type="number" min="1" max="20" value={maxUploadMb} onChange={(e) => setMaxUploadMb(e.target.value)} />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">State Helpline Reference</label>
                    <Input value={defaultHelpline} onChange={(e) => setDefaultHelpline(e.target.value)} />
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-4">
                  <div>
                    <div className="text-xs font-bold text-slate-800">Maintenance Mode</div>
                    <p className="text-[11px] text-slate-500">
                      Temporarily flag platform maintenance status for scheduled catalog updates.
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    aria-label="Enable maintenance mode"
                    checked={maintenanceMode}
                    onChange={(e) => setMaintenanceMode(e.target.checked)}
                    className="w-4 h-4 accent-primary rounded"
                  />
                </div>
              </div>
            )}

            <div className="pt-4 border-t border-slate-100 flex items-center justify-end">
              <Button type="submit" disabled={saving || loading} variant="default" className="bg-primary hover:bg-primary-light">
                {saving ? "Saving..." : "Save Changes"}
              </Button>
            </div>
          </form>

          <AdminFooter />
        </main>
      </div>
    </div>
  );
}
