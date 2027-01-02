"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Button } from "@/components/ui/Button";
import {
  ArrowLeft,
  Building2,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  Lock,
  MapPin,
  PhoneCall,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Upload,
  XCircle,
} from "lucide-react";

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

const OPEN_TIME_OPTIONS = [
  "08:00 AM",
  "08:30 AM",
  "09:00 AM",
  "09:30 AM",
  "10:00 AM",
  "10:30 AM",
];

const CLOSE_TIME_OPTIONS = [
  "05:00 PM",
  "05:30 PM",
  "06:00 PM",
  "06:30 PM",
  "07:00 PM",
  "07:30 PM",
  "08:00 PM",
  "08:30 PM",
  "09:00 PM",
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
    slotDurationMinutes: 30,
    openTime: "09:30 AM",
    closeTime: "06:30 PM",
    supportsOnline: true,
    supportsOffline: true,
    password: "",
  });

  const [allServicesMode, setAllServicesMode] = useState(true);
  const [selectedServiceSlugs, setSelectedServiceSlugs] = useState<string[]>([]);
  const [availableServices, setAvailableServices] = useState<
    Array<{ slug: string; title_en: string; title_ta: string }>
  >([]);
  const [photoError, setPhotoError] = useState("");
  const [showPassword, setShowPassword] = useState(false);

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

  useEffect(() => {
    fetch("/api/public/services?pageSize=40")
      .then((r) => r.json())
      .then((j) => {
        if (j?.success && Array.isArray(j.data)) {
          setAvailableServices(
            j.data.map((s: { slug: string; title_en: string; title_ta: string }) => ({
              slug: s.slug,
              title_en: s.title_en,
              title_ta: s.title_ta,
            }))
          );
        }
      })
      .catch(() => {});
  }, []);

  const toggleServiceSlug = (slug: string) => {
    setSelectedServiceSlugs((prev) =>
      prev.includes(slug) ? prev.filter((s) => s !== slug) : [...prev, slug]
    );
  };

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
    if (!form.supportsOnline && !form.supportsOffline) {
      setErrorMsg("Enable at least one booking mode (Online Assisted Slots or Offline Walk-In Slots).");
      return;
    }
    if (!allServicesMode && selectedServiceSlugs.length === 0) {
      setErrorMsg("Please choose at least one service, or keep 'All Citizen Services' selected.");
      return;
    }
    setSubmitting(true);
    try {
      const servicesOffered = allServicesMode ? ["all"] : selectedServiceSlugs;
      const res = await fetch("/api/csc/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          servicesOffered,
        }),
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
    <div className="min-h-screen bg-gradient-to-br from-[#050505] via-[#07152D] to-[#102A56] py-8 sm:py-10 px-4 sm:px-6">
      <div className="max-w-6xl mx-auto space-y-6">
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
          <div className="bg-[#07152D] text-white p-6 sm:p-8 border-b border-amber-400/20">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#FFB800]">
              <Building2 className="w-4 h-4" />
              <span>CSC / e-Sevai Partner Onboarding • Public Directory Setup</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold mt-1">
              Register Your CSC Center (100% Free)
            </h1>
            <p className="text-xs sm:text-sm text-blue-100/90 mt-1.5 max-w-3xl">
              <strong>₹0 Registration & Platform Fee</strong> • Fill in accurate centre details below — everything in Sections 1–3 is shown publicly to Tamil Nadu citizens when they choose a nearby CSC centre and book a desk slot.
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
                    <Clock className="w-9 h-9" />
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

                  <div className="max-w-md mx-auto p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs text-left space-y-2">
                    <div className="flex flex-wrap justify-between gap-1">
                      <span className="text-slate-500">Registered Email:</span>
                      <span className="font-bold text-slate-900 break-all">{createdCenter.email}</span>
                    </div>
                    <div className="flex flex-wrap justify-between gap-1">
                      <span className="text-slate-500">Current Status:</span>
                      <span className="font-extrabold text-amber-700">Pending Admin Approval</span>
                    </div>
                    {lastCheckedAt && (
                      <div className="flex flex-wrap justify-between gap-1">
                        <span className="text-slate-500">Last Checked:</span>
                        <span className="text-slate-700 font-semibold">{lastCheckedAt} (auto-checks every 10s)</span>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-col sm:flex-row flex-wrap justify-center gap-3 pt-2">
                    <button
                      type="button"
                      disabled={checkingStatus}
                      onClick={checkLiveApprovalStatus}
                      className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#0066CC] hover:bg-[#004D99] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors disabled:opacity-60"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${checkingStatus ? "animate-spin" : ""}`} />
                      <span>{checkingStatus ? "Checking..." : "Check Approval Status"}</span>
                    </button>
                    <Link
                      href="/csc/login"
                      className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#07152D] text-white text-xs font-bold inline-flex items-center justify-center"
                    >
                      Go to CSC Sign In
                    </Link>
                    <Link
                      href="/"
                      className="min-h-[44px] px-5 py-2.5 rounded-xl border border-slate-300 text-slate-700 text-xs font-bold inline-flex items-center justify-center"
                    >
                      Back to Home
                    </Link>
                  </div>
                </>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-0">
              {/* Left 7 Cols: Structured Citizen-Ready Onboarding Form */}
              <form onSubmit={handleSubmit} className="lg:col-span-7 p-6 sm:p-8 space-y-6 border-b lg:border-b-0 lg:border-r border-slate-200">
                {errorMsg && (
                  <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-sm text-rose-800 flex items-center gap-2.5">
                    <ShieldAlert className="w-5 h-5 shrink-0" />
                    <span className="font-semibold">{errorMsg}</span>
                  </div>
                )}

                {/* Section 1: Centre Identity */}
                <section className="space-y-4">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                    <div>
                      <h2 className="text-base font-extrabold text-[#07152D]">
                        1. Centre Identity (Shown to Citizens)
                      </h2>
                      <p className="text-xs text-slate-500">
                        அரசு சான்றிதழ் & ஸ்லாட் முன்பதிவில் பொதுமக்களுக்குத் தோன்றும் பெயர்
                      </p>
                    </div>
                    <span className="text-[10px] font-extrabold px-2.5 py-1 rounded-full bg-blue-50 text-[#0066CC]">
                      Public Info
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-bold text-[#172B4D] mb-1.5">
                        Center Name (English) *
                      </label>
                      <input
                        type="text"
                        required
                        value={form.centerName}
                        onChange={(e) => setForm({ ...form, centerName: e.target.value })}
                        placeholder="Enter your CSC / e-Sevai centre name"
                        className="w-full min-h-[48px] sm:min-h-[52px] px-4 py-2.5 text-base rounded-xl border border-slate-300 bg-white text-[#172B4D] placeholder:text-slate-400 focus:outline-none focus:border-[#0066CC] focus:ring-4 focus:ring-[#0066CC]/15"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-bold text-[#172B4D] mb-1.5">
                        மையத்தின் பெயர் (தமிழ்)
                      </label>
                      <input
                        type="text"
                        value={form.centerName_ta}
                        onChange={(e) => setForm({ ...form, centerName_ta: e.target.value })}
                        placeholder="உங்கள் CSC / இ-சேவை மையத்தின் பெயர்"
                        className="w-full min-h-[48px] sm:min-h-[52px] px-4 py-2.5 text-base rounded-xl border border-slate-300 bg-white text-[#172B4D] placeholder:text-slate-400 focus:outline-none focus:border-[#0066CC] focus:ring-4 focus:ring-[#0066CC]/15"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-bold text-[#172B4D] mb-1.5">
                        CSC / e-Sevai ID Code *
                      </label>
                      <input
                        type="text"
                        required
                        value={form.cscCode}
                        onChange={(e) => setForm({ ...form, cscCode: e.target.value })}
                        placeholder="Enter official CSC / e-Sevai ID"
                        className="w-full min-h-[48px] sm:min-h-[52px] px-4 py-2.5 text-base rounded-xl border border-slate-300 bg-white text-[#172B4D] placeholder:text-slate-400 focus:outline-none focus:border-[#0066CC] focus:ring-4 focus:ring-[#0066CC]/15"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-bold text-[#172B4D] mb-1.5">
                        Operator / Owner Name *
                      </label>
                      <input
                        type="text"
                        required
                        value={form.ownerName}
                        onChange={(e) => setForm({ ...form, ownerName: e.target.value })}
                        placeholder="Enter centre owner full name"
                        className="w-full min-h-[48px] sm:min-h-[52px] px-4 py-2.5 text-base rounded-xl border border-slate-300 bg-white text-[#172B4D] placeholder:text-slate-400 focus:outline-none focus:border-[#0066CC] focus:ring-4 focus:ring-[#0066CC]/15"
                      />
                    </div>
                  </div>
                </section>

                {/* Section 2: Location, Landmark & Photo */}
                <section className="space-y-4">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                    <div>
                      <h2 className="text-base font-extrabold text-[#07152D]">
                        2. Location & Directions (For Citizen Visit)
                      </h2>
                      <p className="text-xs text-slate-500">
                        அருகிலுள்ள குடிமக்கள் உங்கள் மையத்தை எளிதில் கண்டறிய உதவும் முகவரி & அடையாளம்
                      </p>
                    </div>
                    <span className="text-[10px] font-extrabold px-2.5 py-1 rounded-full bg-blue-50 text-[#0066CC]">
                      Public Info
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-bold text-[#172B4D] mb-1.5">District *</label>
                      <select
                        value={form.district}
                        onChange={(e) => setForm({ ...form, district: e.target.value })}
                        className="w-full min-h-[48px] sm:min-h-[52px] px-4 py-2.5 text-base rounded-xl border border-slate-300 bg-white text-[#172B4D] focus:outline-none focus:border-[#0066CC] focus:ring-4 focus:ring-[#0066CC]/15"
                      >
                        {TN_DISTRICTS.map((d) => (
                          <option key={d} value={d}>
                            {d}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-bold text-[#172B4D] mb-1.5">Pincode *</label>
                      <input
                        type="text"
                        required
                        pattern="[0-9]{6}"
                        value={form.pincode}
                        onChange={(e) => setForm({ ...form, pincode: e.target.value })}
                        placeholder="6-digit pincode"
                        className="w-full min-h-[48px] sm:min-h-[52px] px-4 py-2.5 text-base rounded-xl border border-slate-300 bg-white text-[#172B4D] placeholder:text-slate-400 focus:outline-none focus:border-[#0066CC] focus:ring-4 focus:ring-[#0066CC]/15"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-bold text-[#172B4D] mb-1.5">Full Street Address *</label>
                    <input
                      type="text"
                      required
                      value={form.address}
                      onChange={(e) => setForm({ ...form, address: e.target.value })}
                      placeholder="Door No, Building Name, Street, Area / Taluk"
                      className="w-full min-h-[48px] sm:min-h-[52px] px-4 py-2.5 text-base rounded-xl border border-slate-300 bg-white text-[#172B4D] placeholder:text-slate-400 focus:outline-none focus:border-[#0066CC] focus:ring-4 focus:ring-[#0066CC]/15"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-bold text-[#172B4D] mb-1.5">
                        Nearby Landmark / அடையாளம் (Recommended)
                      </label>
                      <input
                        type="text"
                        value={form.landmark}
                        onChange={(e) => setForm({ ...form, landmark: e.target.value })}
                        placeholder="Nearby landmark (optional)"
                        className="w-full min-h-[48px] sm:min-h-[52px] px-4 py-2.5 text-base rounded-xl border border-slate-300 bg-white text-[#172B4D] placeholder:text-slate-400 focus:outline-none focus:border-[#0066CC] focus:ring-4 focus:ring-[#0066CC]/15"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-bold text-[#172B4D] mb-1.5">
                        Google Maps Location Link (Optional)
                      </label>
                      <input
                        type="url"
                        value={form.mapUrl}
                        onChange={(e) => setForm({ ...form, mapUrl: e.target.value })}
                        placeholder="https://maps.google.com/..."
                        className="w-full min-h-[48px] sm:min-h-[52px] px-4 py-2.5 text-base rounded-xl border border-slate-300 bg-white text-[#172B4D] placeholder:text-slate-400 focus:outline-none focus:border-[#0066CC] focus:ring-4 focus:ring-[#0066CC]/15"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-bold text-[#172B4D] mb-1.5">
                      Center Photo / Board Image (Optional, max 180 KB)
                    </label>
                    <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
                      <input
                        type="text"
                        value={form.photoUrl}
                        onChange={(e) => {
                          setPhotoError("");
                          setForm({ ...form, photoUrl: e.target.value });
                        }}
                        placeholder="https://... or upload image file"
                        className="flex-1 min-h-[48px] px-4 py-2.5 text-base rounded-xl border border-slate-300 bg-white text-[#172B4D] placeholder:text-slate-400 focus:outline-none focus:border-[#0066CC]"
                      />
                      <label className="min-h-[48px] px-4 py-2.5 rounded-xl bg-[#EAF3FF] hover:bg-blue-100 border border-blue-200 text-[#0066CC] text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer shrink-0 transition-colors">
                        <Upload className="w-4 h-4" />
                        <span>Upload Photo</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (!file) return;
                            if (file.size > 180_000) {
                              setPhotoError("Image must be under 180 KB. Please choose a smaller photo or paste a URL.");
                              return;
                            }
                            setPhotoError("");
                            const reader = new FileReader();
                            reader.onload = () => {
                              if (typeof reader.result === "string") {
                                setForm((prev) => ({ ...prev, photoUrl: reader.result as string }));
                              }
                            };
                            reader.readAsDataURL(file);
                          }}
                        />
                      </label>
                    </div>
                    {photoError && (
                      <p className="text-xs font-bold text-rose-600 mt-1.5">{photoError}</p>
                    )}
                  </div>
                </section>

                {/* Section 3: Hours, Counters & Services Offered */}
                <section className="space-y-4">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                    <div>
                      <h2 className="text-base font-extrabold text-[#07152D]">
                        3. Working Hours, Counters & Available Services
                      </h2>
                      <p className="text-xs text-slate-500">
                        நேரம், கவுண்டர் எண்ணிக்கை & உங்கள் மையத்தில் செய்யப்படும் சேவைகள்
                      </p>
                    </div>
                    <span className="text-[10px] font-extrabold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700">
                      Live Slot Setup
                    </span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-[#172B4D] mb-1.5">Opening Time</label>
                      <select
                        value={form.openTime}
                        onChange={(e) => setForm({ ...form, openTime: e.target.value })}
                        className="w-full min-h-[48px] px-3 py-2 text-sm font-bold rounded-xl border border-slate-300 bg-white text-[#172B4D]"
                      >
                        {OPEN_TIME_OPTIONS.map((t) => (
                          <option key={t} value={t}>
                            {t}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[#172B4D] mb-1.5">Closing Time</label>
                      <select
                        value={form.closeTime}
                        onChange={(e) => setForm({ ...form, closeTime: e.target.value })}
                        className="w-full min-h-[48px] px-3 py-2 text-sm font-bold rounded-xl border border-slate-300 bg-white text-[#172B4D]"
                      >
                        {CLOSE_TIME_OPTIONS.map((t) => (
                          <option key={t} value={t}>
                            {t}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[#172B4D] mb-1.5">Counters (1–12)</label>
                      <input
                        type="number"
                        min={1}
                        max={12}
                        value={form.countersCount}
                        onChange={(e) => setForm({ ...form, countersCount: Number(e.target.value) || 2 })}
                        className="w-full min-h-[48px] px-3 py-2 text-base font-bold rounded-xl border border-slate-300 bg-white text-[#172B4D]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[#172B4D] mb-1.5">Slot Duration</label>
                      <select
                        value={form.slotDurationMinutes}
                        onChange={(e) =>
                          setForm({ ...form, slotDurationMinutes: Number(e.target.value) || 30 })
                        }
                        className="w-full min-h-[48px] px-3 py-2 text-sm font-bold rounded-xl border border-slate-300 bg-white text-[#172B4D]"
                      >
                        {[15, 20, 30, 45, 60].map((mins) => (
                          <option key={mins} value={mins}>
                            {mins} mins
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <label className="flex items-center gap-3 min-h-[48px] text-sm font-bold text-[#172B4D] px-4 py-2.5 rounded-xl border border-slate-300 bg-[#F4F8FD] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={form.supportsOnline}
                        onChange={(e) => setForm({ ...form, supportsOnline: e.target.checked })}
                        className="w-5 h-5 rounded accent-[#0066CC]"
                      />
                      <span>Online Assisted Slots (Public Booking)</span>
                    </label>
                    <label className="flex items-center gap-3 min-h-[48px] text-sm font-bold text-[#172B4D] px-4 py-2.5 rounded-xl border border-slate-300 bg-[#F4F8FD] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={form.supportsOffline}
                        onChange={(e) => setForm({ ...form, supportsOffline: e.target.checked })}
                        className="w-5 h-5 rounded accent-[#0066CC]"
                      />
                      <span>Offline Walk-In Queue Counter</span>
                    </label>
                  </div>

                  {/* Services Offered Selector */}
                  <div className="p-4 rounded-2xl bg-[#F4F8FD] border border-slate-200 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-sm font-extrabold text-[#07152D]">
                        Services Offered at Your Centre
                      </span>
                      <div className="inline-flex rounded-xl bg-white border border-slate-200 p-1 text-xs">
                        <button
                          type="button"
                          onClick={() => setAllServicesMode(true)}
                          className={`px-3 py-1.5 rounded-lg font-bold transition-colors ${
                            allServicesMode ? "bg-[#0066CC] text-white" : "text-slate-600"
                          }`}
                        >
                          All Services (Recommended)
                        </button>
                        <button
                          type="button"
                          onClick={() => setAllServicesMode(false)}
                          className={`px-3 py-1.5 rounded-lg font-bold transition-colors ${
                            !allServicesMode ? "bg-[#0066CC] text-white" : "text-slate-600"
                          }`}
                        >
                          Pick Specific ({selectedServiceSlugs.length})
                        </button>
                      </div>
                    </div>

                    {allServicesMode ? (
                      <p className="text-xs text-slate-600">
                        Your centre will appear for all Tamil Nadu e-Sevai certificates, revenue guides, and welfare scheme appointments.
                      </p>
                    ) : (
                      <div className="flex flex-wrap gap-2 max-h-40 overflow-y-auto pt-1">
                        {availableServices.map((svc) => {
                          const active = selectedServiceSlugs.includes(svc.slug);
                          return (
                            <button
                              key={svc.slug}
                              type="button"
                              onClick={() => toggleServiceSlug(svc.slug)}
                              className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors ${
                                active
                                  ? "bg-[#07152D] text-white border-[#07152D]"
                                  : "bg-white text-slate-700 border-slate-300 hover:border-[#0066CC]"
                              }`}
                            >
                              {svc.title_en}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </section>

                {/* Section 4: Citizen Contact & Private Login Credentials */}
                <section className="space-y-4">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                    <div>
                      <h2 className="text-base font-extrabold text-[#07152D]">
                        4. Citizen Contact & Partner Account Login
                      </h2>
                      <p className="text-xs text-slate-500">
                        மொபைல் எண் பொதுமக்களுக்குத் தோன்றும்; Email & Password உள்நுழைவுக்கு மட்டுமே
                      </p>
                    </div>
                    <span className="text-[10px] font-extrabold px-2.5 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                      Account Setup
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-bold text-[#172B4D] mb-1.5">
                        Public Contact Mobile Number *
                      </label>
                      <input
                        type="tel"
                        required
                        pattern="[6-9][0-9]{9}"
                        value={form.phone}
                        onChange={(e) => setForm({ ...form, phone: e.target.value })}
                        placeholder="Enter 10-digit mobile number"
                        className="w-full min-h-[48px] sm:min-h-[52px] px-4 py-2.5 text-base rounded-xl border border-slate-300 bg-white text-[#172B4D] placeholder:text-slate-400 focus:outline-none focus:border-[#0066CC] focus:ring-4 focus:ring-[#0066CC]/15"
                      />
                      <p className="text-[11px] text-slate-500 mt-1">
                        Shown on your public centre card & citizen QR receipt.
                      </p>
                    </div>
                    <div>
                      <label className="block text-sm font-bold text-[#172B4D] mb-1.5">
                        Private Login Email *
                      </label>
                      <input
                        type="email"
                        required
                        autoComplete="off"
                        spellCheck={false}
                        value={form.email}
                        onChange={(e) => setForm({ ...form, email: e.target.value })}
                        placeholder="Enter your CSC login email"
                        className="w-full min-h-[48px] sm:min-h-[52px] px-4 py-2.5 text-base rounded-xl border border-slate-300 bg-white text-[#172B4D] placeholder:text-slate-400 focus:outline-none focus:border-[#0066CC] focus:ring-4 focus:ring-[#0066CC]/15"
                      />
                      <p className="text-[11px] text-slate-500 mt-1">
                        Private — used only to sign in & receive status alerts.
                      </p>
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-bold text-[#172B4D] mb-1.5">
                      Create Password (min 8 chars) *
                    </label>
                    <div className="relative">
                      <input
                        type={showPassword ? "text" : "password"}
                        required
                        autoComplete="new-password"
                        minLength={8}
                        value={form.password}
                        onChange={(e) => setForm({ ...form, password: e.target.value })}
                        placeholder="Strong password"
                        className="w-full min-h-[48px] sm:min-h-[52px] pl-4 pr-12 py-2.5 text-base rounded-xl border border-slate-300 bg-white text-[#172B4D] placeholder:text-slate-400 focus:outline-none focus:border-[#0066CC] focus:ring-4 focus:ring-[#0066CC]/15"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((p) => !p)}
                        aria-label={showPassword ? "Hide password" : "Show password"}
                        className="absolute right-3 top-1/2 -translate-y-1/2 p-2 text-slate-500 hover:text-slate-800"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                </section>

                <Button
                  type="submit"
                  disabled={submitting}
                  className="w-full min-h-[52px] rounded-xl bg-[#0066CC] hover:bg-[#07152D] text-white text-base font-extrabold"
                >
                  {submitting ? "Submitting Registration..." : "Submit CSC Registration for Admin Approval"}
                </Button>
              </form>

              {/* Right 5 Cols: Live Public Citizen Card Preview */}
              <aside className="lg:col-span-5 bg-[#F4F8FD] p-6 sm:p-8 flex flex-col justify-between gap-6">
                <div className="space-y-4 lg:sticky lg:top-8">
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#07152D] text-[#FFB800] text-[11px] font-extrabold uppercase tracking-wide">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Live Citizen Preview</span>
                  </div>
                  <div>
                    <h2 className="text-lg font-extrabold text-[#07152D]">
                      How Citizens Will See Your Centre
                    </h2>
                    <p className="text-xs text-slate-600 mt-0.5">
                      பொதுமக்கள் ஸ்லாட் முன்பதிவு செய்யும் போது உங்கள் மையம் கீழே உள்ளவாறு தோன்றும்:
                    </p>
                  </div>

                  {/* Preview Card mirroring CentreFinderStep & CscCentresDirectory */}
                  <div className="bg-white rounded-2xl border-2 border-[#0066CC]/25 p-5 shadow-md space-y-4">
                    <div className="flex items-start gap-3.5">
                      <Image
                        src={form.photoUrl || "/assets/icon-192x192.png"}
                        alt={form.centerName || "CSC Preview"}
                        width={60}
                        height={60}
                        unoptimized
                        className="w-15 h-15 rounded-2xl object-cover border border-slate-200 bg-slate-100 shrink-0"
                      />
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-extrabold">
                            <ShieldCheck className="w-3 h-3" />
                            <span>Verified (After Admin Approval)</span>
                          </span>
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                            {form.cscCode.trim() ? form.cscCode.toUpperCase() : "TN-CSC-ID"}
                          </span>
                        </div>
                        <h3 className="font-extrabold text-base text-[#07152D] leading-snug">
                          {form.centerName.trim() || "Your CSC Centre Name"}
                        </h3>
                        {form.centerName_ta.trim() && (
                          <p className="text-xs font-semibold text-slate-600 font-tamil">
                            {form.centerName_ta}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="text-xs text-slate-700 space-y-2 pt-2 border-t border-slate-100">
                      <div className="flex items-start gap-2">
                        <MapPin className="w-4 h-4 text-[#0066CC] shrink-0 mt-0.5" />
                        <span>
                          {form.address.trim() || "Street Address"}
                          {form.landmark.trim() ? ` (${form.landmark.trim()})` : ""},{" "}
                          {form.district} – {form.pincode.trim() || "600000"}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 font-semibold">
                        <span className="inline-flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5 text-[#0066CC]" />
                          <span>{form.openTime} – {form.closeTime}</span>
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <PhoneCall className="w-3.5 h-3.5 text-emerald-600" />
                          <span>{form.phone.trim() || "98XXXXXXXX"}</span>
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <Building2 className="w-3.5 h-3.5 text-slate-500" />
                          <span>{form.countersCount} Desks • {form.slotDurationMinutes}m slots</span>
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-1.5 text-[10.5px] font-bold pt-2 border-t border-slate-100">
                      {form.supportsOnline && (
                        <span className="px-2.5 py-1 rounded-lg bg-blue-50 text-[#0066CC] border border-blue-200">
                          Online Booking Enabled
                        </span>
                      )}
                      {form.supportsOffline && (
                        <span className="px-2.5 py-1 rounded-lg bg-amber-50 text-amber-800 border border-amber-200">
                          Walk-In Counter Enabled
                        </span>
                      )}
                      <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700">
                        {allServicesMode
                          ? "All e-Sevai & Welfare Services"
                          : `${selectedServiceSlugs.length} Selected Services`}
                      </span>
                    </div>
                  </div>

                  <div className="p-4 rounded-2xl bg-white border border-slate-200 text-xs text-slate-600 space-y-1.5">
                    <div className="font-extrabold text-[#07152D]">What happens after you submit?</div>
                    <p>
                      1. Your profile enters <strong>Pending Admin Approval</strong> for quick CSC ID verification.
                    </p>
                    <p>
                      2. Once approved by MAKKAL AI Admin, citizens across <strong>{form.district}</strong> can book slots at your desks immediately.
                    </p>
                  </div>
                </div>
              </aside>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
