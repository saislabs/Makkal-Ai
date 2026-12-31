"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { ArrowLeft, Building2, CheckCircle2, Clock, Lock, RefreshCw, ShieldAlert, XCircle } from "lucide-react";

const TN_DISTRICTS = [
  "Ariyalur",
  "Chengalpattu",
  "Chennai",
  "Coimbatore",
  "Cuddalore",
  "Dharmapuri",
  "Dindigul",
  "Erode",
  "Kallakurichi",
  "Kancheepuram",
  "Kanniyakumari",
  "Karur",
  "Krishnagiri",
  "Madurai",
  "Mayiladuthurai",
  "Nagapattinam",
  "Namakkal",
  "Nilgiris",
  "Perambalur",
  "Pudukkottai",
  "Ramanathapuram",
  "Ranipet",
  "Salem",
  "Sivaganga",
  "Tenkasi",
  "Thanjavur",
  "Theni",
  "Thoothukudi",
  "Tiruchirappalli",
  "Tirunelveli",
  "Tirupattur",
  "Tiruppur",
  "Tiruvallur",
  "Tiruvannamalai",
  "Tiruvarur",
  "Vellore",
  "Viluppuram",
  "Virudhunagar",
];

export default function CscRegisterPage() {
  const [form, setForm] = useState({
    centerName: "",
    centerName_ta: "",
    cscCode: "",
    ownerName: "",
    email: "",
    phone: "",
    district: "Chennai",
    address: "",
    pincode: "",
    landmark: "",
    photoUrl: "",
    mapUrl: "",
    countersCount: 3,
    supportsOnline: true,
    supportsOffline: true,
    password: "",
  });

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [checkingStatus, setCheckingStatus] = useState(false);
  const [lastCheckedAt, setLastCheckedAt] = useState<string>("");
  const [createdCenter, setCreatedCenter] = useState<{
    centerName: string;
    cscCode: string;
    district: string;
    email: string;
    approvalStatus: "pending_approval" | "approved" | "rejected" | "suspended";
    rejectionReason?: string | null;
  } | null>(null);

  const checkLiveApprovalStatus = React.useCallback(async () => {
    if (!form.email || !form.password) return;
    setCheckingStatus(true);
    try {
      const res = await fetch("/api/csc/status", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: form.email, password: form.password }),
      });
      const json = await res.json();
      if (res.ok && json?.success && json.data) {
        setCreatedCenter((prev) =>
          prev
            ? {
                ...prev,
                approvalStatus: json.data.approvalStatus,
                rejectionReason: json.data.rejectionReason,
              }
            : prev
        );
        setLastCheckedAt(new Date().toLocaleTimeString());
      }
    } catch {
      // Non-fatal polling retry
    } finally {
      setCheckingStatus(false);
    }
  }, [form.email, form.password]);

  useEffect(() => {
    if (!createdCenter || createdCenter.approvalStatus !== "pending_approval") return;
    const poll = setInterval(() => {
      if (typeof document === "undefined" || document.visibilityState === "visible") {
        checkLiveApprovalStatus();
      }
    }, 10_000);
    return () => clearInterval(poll);
  }, [createdCenter, checkLiveApprovalStatus]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setSubmitting(true);
    try {
      const res = await fetch("/api/csc/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const json = await res.json();
      if (!res.ok || !json?.success) {
        setErrorMsg(json?.message || "Could not register CSC center.");
        return;
      }
      setCreatedCenter({
        centerName: json.data.centerName,
        cscCode: json.data.cscCode,
        district: json.data.district,
        email: json.data.email,
        approvalStatus: json.data.approvalStatus || "pending_approval",
      });
      setLastCheckedAt(new Date().toLocaleTimeString());
    } catch {
      setErrorMsg("Network error while registering CSC center.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#050505] via-[#07152D] to-[#102A56] py-10 px-4 sm:px-6">
      <div className="max-w-2xl mx-auto space-y-6">
        <div className="flex items-center justify-between text-xs text-blue-200">
          <Link href="/csc/login" className="inline-flex items-center gap-1.5 hover:text-white font-semibold">
            <ArrowLeft className="w-4 h-4" />
            <span>Back to CSC Sign In</span>
          </Link>
          <Link href="/" className="hover:text-amber-300 font-semibold">
            Home
          </Link>
        </div>

        <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden">
          <div className="bg-[#07152D] text-white p-6 border-b border-amber-400/20">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#FFB800]">
              <Building2 className="w-4 h-4" />
              <span>CSC / e-Sevai Partner Onboarding</span>
            </div>
            <h1 className="text-2xl font-extrabold mt-1">Register Your CSC Center (100% Free)</h1>
            <p className="text-xs text-blue-100/90 mt-1">
              <strong>₹0 Registration & Platform Fee</strong> • After submission, your CSC account stays in <strong>Pending Admin Approval</strong> until verified by a MAKKAL AI Administrator.
            </p>
          </div>

          {createdCenter ? (
            <div className="p-6 sm:p-8 text-center space-y-5">
              {createdCenter.approvalStatus === "approved" ? (
                <>
                  <div className="w-16 h-16 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
                    <CheckCircle2 className="w-9 h-9" />
                  </div>
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100 text-emerald-900 text-xs font-extrabold">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>ADMIN APPROVED • ACCOUNT ACTIVE</span>
                  </div>
                  <h2 className="text-xl font-extrabold text-slate-900">
                    Your CSC Center is Approved!
                  </h2>
                  <p className="text-sm text-slate-600 max-w-md mx-auto">
                    <strong>{createdCenter.centerName}</strong> ({createdCenter.cscCode}) has been verified and approved by MAKKAL AI Admin. You can now sign in to your CSC Dashboard.
                  </p>
                  <div className="flex flex-wrap justify-center gap-3 pt-2">
                    <Link
                      href="/csc/login"
                      className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold transition-colors"
                    >
                      Sign In to CSC Dashboard →
                    </Link>
                  </div>
                </>
              ) : createdCenter.approvalStatus === "rejected" || createdCenter.approvalStatus === "suspended" ? (
                <>
                  <div className="w-16 h-16 rounded-2xl bg-rose-100 text-rose-700 flex items-center justify-center mx-auto">
                    <XCircle className="w-9 h-9" />
                  </div>
                  <h2 className="text-xl font-extrabold text-rose-900">
                    Registration {createdCenter.approvalStatus === "rejected" ? "Rejected" : "Suspended"} by Admin
                  </h2>
                  <p className="text-sm text-slate-600 max-w-md mx-auto">
                    {createdCenter.rejectionReason || "Please contact MAKKAL AI Admin support for verification details."}
                  </p>
                </>
              ) : (
                <>
                  <div className="w-16 h-16 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center mx-auto border-2 border-amber-300">
                    <Clock className="w-9 h-9 animate-pulse" />
                  </div>
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-100 text-amber-900 border border-amber-300 text-xs font-extrabold">
                    <Lock className="w-3.5 h-3.5" />
                    <span>WAITING FOR ADMIN APPROVAL • DASHBOARD LOCKED</span>
                  </div>
                  <h2 className="text-xl font-extrabold text-slate-900">
                    Registration Submitted! Waiting for Admin Approval
                  </h2>
                  <p className="text-sm text-slate-600 max-w-md mx-auto">
                    <strong>{createdCenter.centerName}</strong> ({createdCenter.cscCode} • {createdCenter.district}) has been saved successfully.{" "}
                    <span className="font-semibold text-slate-800">
                      Your CSC Panel will stay locked until a MAKKAL AI Admin verifies and approves your center.
                    </span>
                  </p>
                  <p className="text-xs text-blue-900 bg-blue-50 border border-blue-200 rounded-2xl p-3.5 max-w-md mx-auto font-medium">
                    உங்கள் CSC மையம் பதிவு செய்யப்பட்டுவிட்டது. Admin ஒப்புதல் அளிக்கும் வரை CSC Dashboard திறக்கப்படாது (Waiting Status).
                  </p>

                  <div className="max-w-md mx-auto p-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-xs text-left space-y-1.5">
                    <div className="flex justify-between">
                      <span className="text-slate-500">Registered Email:</span>
                      <span className="font-bold text-slate-900">{createdCenter.email}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Current Status:</span>
                      <span className="font-extrabold text-amber-700">Pending Admin Approval</span>
                    </div>
                    {lastCheckedAt && (
                      <div className="flex justify-between">
                        <span className="text-slate-500">Last Checked:</span>
                        <span className="text-slate-700 font-semibold">{lastCheckedAt} (auto-checks every 10s)</span>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap justify-center gap-3 pt-2">
                    <button
                      type="button"
                      disabled={checkingStatus}
                      onClick={checkLiveApprovalStatus}
                      className="px-5 py-2.5 rounded-xl bg-[#0066CC] hover:bg-[#004D99] text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors disabled:opacity-60"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${checkingStatus ? "animate-spin" : ""}`} />
                      <span>{checkingStatus ? "Checking..." : "Check Approval Status"}</span>
                    </button>
                    <Link
                      href="/csc/login"
                      className="px-5 py-2.5 rounded-xl bg-[#07152D] text-white text-xs font-bold"
                    >
                      Go to CSC Sign In
                    </Link>
                    <Link
                      href="/"
                      className="px-5 py-2.5 rounded-xl border border-slate-300 text-slate-700 text-xs font-bold"
                    >
                      Back to Home
                    </Link>
                  </div>
                </>
              )}
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="p-6 sm:p-8 space-y-4">
              {errorMsg && (
                <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 shrink-0" />
                  <span className="font-semibold">{errorMsg}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Center Name (English) *</label>
                  <input
                    type="text"
                    required
                    value={form.centerName}
                    onChange={(e) => setForm({ ...form, centerName: e.target.value })}
                    placeholder="e.g. Velachery Citizen CSC Hub"
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">மையத்தின் பெயர் (தமிழ்)</label>
                  <input
                    type="text"
                    value={form.centerName_ta}
                    onChange={(e) => setForm({ ...form, centerName_ta: e.target.value })}
                    placeholder="வேளச்சேரி குடிமக்கள் CSC மையம்"
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">CSC / e-Sevai ID Code *</label>
                  <input
                    type="text"
                    required
                    value={form.cscCode}
                    onChange={(e) => setForm({ ...form, cscCode: e.target.value })}
                    placeholder="e.g. TN-CHN-8821"
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Operator / Owner Name *</label>
                  <input
                    type="text"
                    required
                    value={form.ownerName}
                    onChange={(e) => setForm({ ...form, ownerName: e.target.value })}
                    placeholder="e.g. Senthil Kumar"
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Official Email *</label>
                  <input
                    type="email"
                    required
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    placeholder="center@example.com"
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Mobile Number *</label>
                  <input
                    type="tel"
                    required
                    pattern="[6-9][0-9]{9}"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    placeholder="9876543210"
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">District *</label>
                  <select
                    value={form.district}
                    onChange={(e) => setForm({ ...form, district: e.target.value })}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 bg-white"
                  >
                    {TN_DISTRICTS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Pincode *</label>
                  <input
                    type="text"
                    required
                    pattern="[0-9]{6}"
                    value={form.pincode}
                    onChange={(e) => setForm({ ...form, pincode: e.target.value })}
                    placeholder="600042"
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Full Address *</label>
                <input
                  type="text"
                  required
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                  placeholder="Door No, Street, Area"
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Center Photo URL or Upload (Optional)
                  </label>
                  <input
                    type="text"
                    value={form.photoUrl}
                    onChange={(e) => setForm({ ...form, photoUrl: e.target.value })}
                    placeholder="https://... or choose file below"
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 mb-1.5"
                  />
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (!file || file.size > 180_000) return;
                      const reader = new FileReader();
                      reader.onload = () => {
                        if (typeof reader.result === "string") {
                          setForm((prev) => ({ ...prev, photoUrl: reader.result as string }));
                        }
                      };
                      reader.readAsDataURL(file);
                    }}
                    className="text-[11px] text-slate-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Google Maps Location Link (Optional)
                  </label>
                  <input
                    type="url"
                    value={form.mapUrl}
                    onChange={(e) => setForm({ ...form, mapUrl: e.target.value })}
                    placeholder="https://maps.google.com/..."
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Service Counters</label>
                  <input
                    type="number"
                    min={1}
                    max={12}
                    value={form.countersCount}
                    onChange={(e) => setForm({ ...form, countersCount: Number(e.target.value) || 2 })}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300"
                  />
                </div>
                <label className="flex items-center gap-2 text-xs font-semibold text-slate-800 p-2 rounded-xl border border-slate-200 bg-slate-50">
                  <input
                    type="checkbox"
                    checked={form.supportsOffline}
                    onChange={(e) => setForm({ ...form, supportsOffline: e.target.checked })}
                  />
                  <span>Offline Walk-In Slots</span>
                </label>
                <label className="flex items-center gap-2 text-xs font-semibold text-slate-800 p-2 rounded-xl border border-slate-200 bg-slate-50">
                  <input
                    type="checkbox"
                    checked={form.supportsOnline}
                    onChange={(e) => setForm({ ...form, supportsOnline: e.target.checked })}
                  />
                  <span>Online Assisted Slots</span>
                </label>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Create Password (min 8 chars) *</label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  placeholder="Strong password"
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300"
                />
              </div>

              <Button
                type="submit"
                disabled={submitting}
                className="w-full rounded-xl py-3 bg-[#07152D] hover:bg-[#102A56] text-white font-bold"
              >
                {submitting ? "Submitting Registration..." : "Submit CSC Registration for Admin Approval"}
              </Button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
