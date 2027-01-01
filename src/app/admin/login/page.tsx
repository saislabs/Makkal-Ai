"use client";

import React, { useState, useEffect, useCallback } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { adminLoginSchema, AdminLoginFormValues } from "@/lib/validations/schemas";
import {
  Lock,
  Mail,
  ShieldCheck,
  ArrowRight,
  AlertCircle,
  Eye,
  EyeOff,
  RefreshCw,
  ShieldAlert,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { FormField } from "@/components/shared/FormField";
import { getClientAppCheckHeaders } from "@/lib/firebase/app-check-client";

export default function AdminLoginPage() {
  const router = useRouter();
  const [authError, setAuthError] = useState("");
  const [mfaRequired, setMfaRequired] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [challengeImage, setChallengeImage] = useState<string>("");
  const [isLoadingChallenge, setIsLoadingChallenge] = useState(true);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<AdminLoginFormValues>({
    resolver: zodResolver(adminLoginSchema),
    defaultValues: {
      email: "",
      password: "",
      challengeToken: "",
      challengeAnswer: "",
      totpCode: "",
    },
  });

  const fetchChallenge = useCallback(async (clearError = false) => {
    setIsLoadingChallenge(true);
    if (clearError) {
      setAuthError("");
    }
    try {
      const res = await fetch("/api/auth/challenge", { cache: "no-store" });
      const json = await res.json().catch(() => null);
      if (res.ok && json?.success && json.data) {
        setValue("challengeToken", json.data.challengeToken, { shouldValidate: false });
        setValue("challengeAnswer", "", { shouldValidate: false });
        setChallengeImage(json.data.imageDataUrl);
      } else {
        setChallengeImage("");
        setAuthError(
          json?.message || "Unable to load security verification challenge. Please refresh."
        );
      }
    } catch {
      setChallengeImage("");
      setAuthError("Unable to load security verification challenge. Please refresh.");
    } finally {
      setIsLoadingChallenge(false);
    }
  }, [setValue]);

  useEffect(() => {
    fetchChallenge(false);
  }, [fetchChallenge]);

  const onSubmit = async (data: AdminLoginFormValues) => {
    setAuthError("");
    try {
      const appCheckHeaders = await getClientAppCheckHeaders();
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...appCheckHeaders },
        body: JSON.stringify(data),
      });
      const result = await res.json();
      if (!result.success) {
        if (result.error === "MFA_REQUIRED") {
          setMfaRequired(true);
        }
        setAuthError(result.message || "Invalid administrator credentials");
        // Always issue a fresh single-use verification challenge after any failed login attempt
        await fetchChallenge();
        return;
      }
      localStorage.setItem("makkal_ai_admin_auth", "true");
      router.push("/admin/dashboard");
    } catch {
      setAuthError("Authentication service connection error. Please try again.");
      await fetchChallenge();
    }
  };

  return (
    <main id="main-content" className="min-h-screen w-full max-w-full bg-gradient-to-br from-[#07142B] via-[#102A56] to-[#1E3A8A] flex flex-col justify-center items-center px-4 py-6 sm:p-6 relative overflow-x-hidden">
      {/* Subtle geometric pattern & ambient accents */}
      <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#F59E0B_1px,transparent_1px)] [background-size:24px_24px] pointer-events-none" />
      <div className="absolute -top-32 -right-32 w-80 h-80 bg-blue-500/20 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-32 -left-32 w-80 h-80 bg-amber-500/15 rounded-full blur-3xl pointer-events-none" />

      <div className="w-full max-w-[440px] min-w-0 bg-white rounded-3xl p-5 sm:p-8 shadow-2xl border border-white/25 relative z-10 space-y-5">
        {/* Brand Header */}
        <div className="text-center space-y-2.5">
          <div className="w-[72px] h-[72px] rounded-full mx-auto flex items-center justify-center">
            <Image
              src="/assets/icon-192x192.png"
              alt="MAKKAL AI Official Logo"
              width={72}
              height={72}
              className="w-full h-full object-contain rounded-full drop-shadow-[0_4px_12px_rgba(7,21,45,0.22)]"
              priority
            />
          </div>
          <div className="space-y-1">
            <h1 className="text-2xl font-extrabold text-[#07152D] tracking-tight leading-none">
              MAKKAL <span className="text-[#008CFF]">AI</span>
            </h1>
            <p className="text-[11px] font-bold text-slate-600 uppercase tracking-widest">
              Public Service Admin Portal
            </p>
            <div className="pt-0.5 inline-flex items-center space-x-1.5 px-3 py-0.5 rounded-full bg-slate-100 border border-slate-200/80 text-[11px] text-slate-600 font-medium">
              <span>Powered by</span>
              <strong className="text-primary font-bold">SAISNOVA Technologies</strong>
            </div>
          </div>
        </div>

        {/* Auth Error Banner */}
        {authError && (
          <div
            role="alert"
            className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-start space-x-2.5 shadow-sm"
          >
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-600 mt-0.5" />
            <span className="font-medium leading-relaxed">{authError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
          <input type="hidden" {...register("challengeToken")} />

          {/* Administrator Email */}
          <FormField label="Administrator Email" required error={errors.email?.message}>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                {...register("email")}
                type="email"
                aria-label="Administrator Email"
                autoComplete="off"
                spellCheck={false}
                placeholder="Enter administrator email"
                className="w-full min-h-[48px] sm:min-h-[52px] pl-10 pr-4 rounded-xl border border-slate-300 bg-white text-base text-[#172B4D] placeholder:text-slate-400 focus:outline-none focus:border-[#0066CC] focus:ring-4 focus:ring-[#0066CC]/15 transition-all"
              />
            </div>
          </FormField>

          {/* Security Password */}
          <FormField label="Security Password" required error={errors.password?.message}>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                {...register("password")}
                type={showPassword ? "text" : "password"}
                aria-label="Security Password"
                autoComplete="current-password"
                placeholder="Enter security password"
                className="w-full min-h-[48px] sm:min-h-[52px] pl-10 pr-12 rounded-xl border border-slate-300 bg-white text-base text-[#172B4D] placeholder:text-slate-400 focus:outline-none focus:border-[#0066CC] focus:ring-4 focus:ring-[#0066CC]/15 transition-all"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 w-9 h-9 rounded-lg text-slate-500 hover:text-[#172B4D] hover:bg-slate-100 flex items-center justify-center transition-colors"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </FormField>

          {/* Optional Multi-Factor Authentication Code (shown when ADMIN_TOTP_SECRET is active) */}
          {mfaRequired && (
            <FormField label="Authenticator Code (MFA)" required error={errors.totpCode?.message}>
              <div className="relative">
                <ShieldCheck className="w-4 h-4 text-emerald-600 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  {...register("totpCode")}
                  type="text"
                  inputMode="numeric"
                  aria-label="Authenticator Code"
                  autoComplete="one-time-code"
                  maxLength={6}
                  placeholder="Enter 6-digit authenticator code"
                  className="w-full min-h-[48px] sm:min-h-[52px] pl-10 pr-4 rounded-xl border border-emerald-300 bg-emerald-50/40 text-base font-mono font-bold tracking-[0.2em] text-[#172B4D] placeholder:font-sans placeholder:font-normal placeholder:tracking-normal placeholder:text-slate-400 focus:bg-white focus:outline-none focus:border-emerald-600 focus:ring-4 focus:ring-emerald-500/15 transition-all"
                />
              </div>
            </FormField>
          )}

          {/* Human Verification Security Challenge */}
          <div className="rounded-2xl border border-slate-200 bg-[#F4F8FD] p-4 space-y-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center space-x-1.5 text-sm font-bold text-[#172B4D]">
                <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0" />
                <span>Human Verification</span>
                <span className="text-rose-500">*</span>
              </div>
              <span className="text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-blue-50 text-[#0066CC] border border-blue-200/70 whitespace-nowrap">
                Anti-Brute-Force
              </span>
            </div>

            <div className="flex items-center gap-2.5 min-w-0">
              <div className="flex-1 min-w-0 h-[56px] sm:h-[60px] px-2 rounded-xl border border-slate-200 bg-white flex items-center justify-center overflow-hidden shadow-xs select-none">
                {isLoadingChallenge ? (
                  <div className="flex items-center space-x-2 text-xs text-slate-400 font-medium">
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Loading check...</span>
                  </div>
                ) : !challengeImage ? (
                  <div className="flex items-center space-x-1.5 text-xs text-rose-600 font-medium px-2 text-center">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>Unavailable — click refresh</span>
                  </div>
                ) : (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={challengeImage}
                    alt="Human verification code"
                    className="max-h-full max-w-full w-auto h-auto object-contain pointer-events-none select-none"
                    draggable={false}
                  />
                )}
              </div>

              <button
                type="button"
                onClick={() => fetchChallenge(true)}
                disabled={isLoadingChallenge}
                title="Generate new verification code"
                aria-label="Refresh human verification code"
                className="h-[56px] sm:h-[60px] w-12 shrink-0 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 active:scale-95 text-slate-600 hover:text-[#0066CC] flex items-center justify-center transition-all shadow-xs disabled:opacity-50"
              >
                <RefreshCw className={`w-4 h-4 ${isLoadingChallenge ? "animate-spin" : ""}`} />
              </button>
            </div>

            <div>
              <input
                {...register("challengeAnswer")}
                type="text"
                aria-label="Human verification security code"
                autoComplete="off"
                spellCheck={false}
                maxLength={8}
                placeholder="Enter 6-character code"
                className="w-full min-h-[48px] sm:min-h-[52px] px-4 rounded-xl border border-slate-300 bg-white text-base font-mono font-bold tracking-[0.18em] uppercase text-[#172B4D] placeholder:font-sans placeholder:font-normal placeholder:tracking-normal placeholder:normal-case placeholder:text-slate-400 focus:outline-none focus:border-[#0066CC] focus:ring-4 focus:ring-[#0066CC]/15 transition-all"
              />
              {errors.challengeAnswer?.message && (
                <p className="mt-1.5 text-xs font-medium text-rose-600">
                  {errors.challengeAnswer.message}
                </p>
              )}
              {!errors.challengeAnswer?.message && errors.challengeToken?.message && (
                <p className="mt-1.5 text-xs font-medium text-rose-600">
                  {errors.challengeToken.message}
                </p>
              )}
            </div>
          </div>

          <div className="pt-1">
            <Button
              type="submit"
              variant="default"
              size="lg"
              className="w-full rounded-xl font-bold shadow-md flex items-center justify-center space-x-2"
              disabled={isSubmitting || isLoadingChallenge}
            >
              <span>{isSubmitting ? "Verifying & Signing In..." : "Sign In to Admin Portal"}</span>
              <ArrowRight className="w-4 h-4" />
            </Button>
          </div>
        </form>

        {/* Security Assurance Notice */}
        <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 text-xs text-slate-600 space-y-1">
          <div className="font-bold text-slate-800 flex items-center space-x-1.5">
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>Authorized Access Only</span>
          </div>
          <p className="text-[11px] text-slate-500 leading-relaxed">
            Protected by single-use human verification, HMAC-SHA256 sessions & brute-force lockout.
          </p>
        </div>

        {/* Footer Links */}
        <div className="text-center pt-1 space-y-1.5">
          <div>
            <Link
              href="/"
              className="text-xs text-secondary hover:text-secondary-dark font-semibold hover:underline"
            >
              ← Return to Citizen Public Website
            </Link>
          </div>
          <div className="text-[11px] text-slate-400">
            © 2027 MAKKAL AI • Powered by <strong className="text-slate-600">SAISNOVA Technologies</strong>
          </div>
        </div>
      </div>
    </main>
  );
}
