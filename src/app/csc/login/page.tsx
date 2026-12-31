"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { ArrowLeft, Building2, Clock, Lock, ShieldAlert, Sparkles } from "lucide-react";

export default function CscLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [pendingNotice, setPendingNotice] = useState<string | null>(null);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setPendingNotice(null);
    setLoading(true);
    try {
      const res = await fetch("/api/csc/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const json = await res.json();
      if (!res.ok || !json?.success) {
        if (json?.error === "PENDING_ADMIN_APPROVAL") {
          setPendingNotice(
            `${json.details?.centerName || "Your CSC Center"} is registered and awaiting Admin approval before dashboard access is enabled.`
          );
          return;
        }
        setErrorMsg(json?.message || "Invalid CSC credentials.");
        return;
      }

      router.replace("/csc/dashboard");
      router.refresh();
    } catch {
      setErrorMsg("Network error while signing in.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#050505] via-[#07152D] to-[#102A56] flex flex-col justify-center py-10 px-4 sm:px-6">
      <div className="max-w-md w-full mx-auto space-y-6">
        <div className="flex items-center justify-between text-xs text-blue-200">
          <Link href="/" className="inline-flex items-center gap-1.5 hover:text-white font-semibold">
            <ArrowLeft className="w-4 h-4" />
            <span>Back to MAKKAL AI</span>
          </Link>
          <Link href="/admin/login" className="hover:text-amber-300 font-semibold">
            Admin Portal →
          </Link>
        </div>

        <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden">
          <div className="bg-[#07152D] text-white p-6 flex items-center gap-3.5 border-b border-amber-400/20">
            <div className="w-12 h-12 rounded-full shrink-0">
              <Image
                src="/assets/icon-192x192.png"
                alt="MAKKAL AI"
                width={48}
                height={48}
                className="w-full h-full object-contain rounded-full"
              />
            </div>
            <div>
              <div className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[#FFB800]">
                <Building2 className="w-3.5 h-3.5" />
                <span>CSC Center Partner Panel</span>
              </div>
              <h1 className="text-xl font-extrabold">CSC Operator Sign In</h1>
            </div>
          </div>

          <form onSubmit={handleLogin} className="p-6 space-y-4">
            {pendingNotice && (
              <div className="p-4 rounded-2xl bg-amber-50 border-2 border-amber-300 text-xs text-amber-950 space-y-2">
                <div className="flex items-start gap-2.5">
                  <Clock className="w-5 h-5 text-amber-600 shrink-0 mt-0.5 animate-pulse" />
                  <div>
                    <div className="font-extrabold text-sm">Waiting for Admin Approval (Dashboard Locked)</div>
                    <p className="mt-0.5">{pendingNotice}</p>
                    <p className="mt-1 text-[11px] text-amber-900 font-semibold">
                      Admin ஒப்புதல் அளிக்கும் வரை CSC Dashboard திறக்கப்படாது.
                    </p>
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-[11px] font-bold"
                >
                  Re-check Approval Status
                </button>
              </div>
            )}

            {errorMsg && (
              <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-start gap-2">
                <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
                <span className="font-semibold">{errorMsg}</span>
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">CSC Registered Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="annanagar@csc.makkal.ai"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#0066CC]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Password</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter CSC partner password"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#0066CC]"
              />
            </div>

            <Button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl py-3 bg-[#07152D] hover:bg-[#102A56] text-white font-bold flex items-center justify-center gap-2"
            >
              <Lock className="w-4 h-4 text-[#FFB800]" />
              <span>{loading ? "Verifying CSC Account..." : "Sign In to CSC Panel"}</span>
            </Button>

            {/* Demo Helper Box */}
            <div className="p-3.5 rounded-2xl bg-blue-50 border border-blue-200 text-xs space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-blue-950 inline-flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5 text-[#0066CC]" />
                  Demo Approved CSC Account
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setEmail("annanagar@csc.makkal.ai");
                    setPassword("MakkalCsc@2026");
                  }}
                  className="px-2.5 py-1 rounded-lg bg-[#0066CC] text-white text-[10px] font-bold hover:bg-[#004D99]"
                >
                  Auto-Fill Demo
                </button>
              </div>
              <div className="text-[11px] text-blue-900">
                Email: <code>annanagar@csc.makkal.ai</code> • Pass: <code>MakkalCsc@2026</code>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 text-center text-xs text-slate-600">
              New CSC Center?{" "}
              <Link href="/csc/register" className="font-extrabold text-[#0066CC] hover:underline">
                Register Center (Requires Admin Approval) →
              </Link>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
