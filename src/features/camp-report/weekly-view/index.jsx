import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowRight,
  Sparkles,
  X,
  Maximize2,
  Calendar,
  UserCheck,
  Eye,
  EyeOff,
  Download,
  FileText,
  Mail,
  Lock,
} from "lucide-react";
import { Card } from "@components/ui/Card";
import { downloadSingleImage } from "@shared/utils/pdfDownload";
import sammaishImg from "@assets/sammaish.png";
import lynwoodImg from "@assets/Lynwood.png";
import bothellImg from "@assets/Bothell.png";
import codieHighLogo from "@assets/Codie-High-logo.webp";
import logoImg from "@assets/full-logo.png";
import { getVideoEmbedUrl } from "../../../utils/video";

const formatDateDisplayLocal = (dateStr) => {
  if (!dateStr) return "";
  const d = new Date(dateStr + "T00:00:00Z");
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
};

const getYouTubeEmbedUrl = getVideoEmbedUrl;

export default function WeeklyCampReportView({
  campId,
  targetClass,
  weekRange,
  instructorNames,
  compiledWeeklyReport,
  weeklyHighlights = [],
  spotlightPhotos = [],
  activeWeekReports = [],
  activePhoto,
  setActivePhoto,
  isLoading,
  needsVerification,
  loginEmail,
  setLoginEmail,
  loginPassword,
  setLoginPassword,
  loginError,
  isLoggingIn,
  isGoogleLoggingIn,
  showPassword,
  setShowPassword,
  handleInlineLogin,
  handleGoogleInlineLogin,
  printRef,
}) {
  const [showPromoModal, setShowPromoModal] = useState(false);
  if (needsVerification) {
    const savedGoogleAccount = (() => {
      try {
        const stored = localStorage.getItem('last_google_account');
        return stored ? JSON.parse(stored) : null;
      } catch {
        return null;
      }
    })();

    return (
      <div className="min-h-screen bg-[#F8FAFC] flex flex-col justify-center items-center p-6 relative overflow-hidden font-sans text-slate-800">
        {/* Soft Ambient Background Blobs */}
        <div className="absolute top-[-10%] left-[-10%] w-[40rem] h-[40rem] rounded-full bg-gradient-to-br from-blue-200/35 to-indigo-100/20 blur-[120px] pointer-events-none" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[40rem] h-[40rem] rounded-full bg-gradient-to-tr from-indigo-100/40 to-blue-50/30 blur-[120px] pointer-events-none" />

        {/* Subtle Grid Overlay */}
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#e2e8f080_1px,transparent_1px),linear-gradient(to_bottom,#e2e8f080_1px,transparent_1px)] bg-[size:24px_24px] pointer-events-none" />

        <div className="w-full max-w-md z-10">
          {/* Premium Card Container matching Admin Login */}
          <div className="relative group">
            {/* Glow Aura Behind Card */}
            <div className="absolute -inset-1 bg-gradient-to-r from-blue-500/20 via-indigo-500/20 to-[#1865F2]/20 rounded-3xl blur-xl opacity-75 group-hover:opacity-100 transition duration-500" />

            <div className="relative bg-white/85 backdrop-blur-2xl border border-white/80 rounded-3xl p-8 sm:p-10 shadow-[0_20px_50px_rgba(15,23,42,0.08)]">
              {/* LevelUp Academy Full Logo */}
              <div className="flex items-center justify-center mb-6">
                <img src={logoImg} alt="LevelUp Academy Logo" className="h-12 sm:h-14 w-auto object-contain" />
              </div>

              {/* Header */}
              <div className="mb-5 text-center">
                <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight mb-1.5">
                  Parent Verification
                </h2>
                <p className="text-slate-500 text-xs font-medium leading-relaxed max-w-sm mx-auto">
                  Verify your credentials to view the weekly report for{" "}
                  <span className="font-bold text-[#1865F2]">
                    {targetClass?.name || "this camp"}
                  </span>.
                </p>
              </div>

              {/* Quick Google One-Click Card if account remembered */}
              {savedGoogleAccount?.email && (
                <div className="mb-6">
                  <div className="p-3 bg-gradient-to-br from-blue-50/70 via-indigo-50/40 to-slate-50 border border-blue-100/80 rounded-2xl shadow-xs transition-all hover:border-blue-200">
                    <div className="flex items-center justify-between mb-2.5">
                      <span className="text-[10px] font-extrabold uppercase tracking-wider text-blue-700/80">
                        Quick Account Access
                      </span>
                      <span className="flex h-2 w-2 relative">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75" />
                        <span className="relative inline-flex rounded-full h-2 w-2 bg-blue-500" />
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={handleGoogleInlineLogin}
                      disabled={isLoggingIn || isGoogleLoggingIn}
                      className="w-full bg-white hover:bg-slate-50 border border-slate-200/80 rounded-xl p-2.5 flex items-center justify-between gap-3 shadow-2xs hover:shadow-xs transition-all duration-200 group/btn cursor-pointer"
                    >
                      <div className="flex items-center gap-2.5 min-w-0 text-left">
                        {savedGoogleAccount.photoURL ? (
                          <img
                            src={savedGoogleAccount.photoURL}
                            alt="Google Profile"
                            className="w-8 h-8 rounded-full object-cover ring-2 ring-blue-500/20 shadow-2xs shrink-0"
                            referrerPolicy="no-referrer"
                          />
                        ) : (
                          <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-blue-600 to-indigo-600 text-white font-black text-xs flex items-center justify-center shrink-0 shadow-2xs">
                            {(savedGoogleAccount.displayName || savedGoogleAccount.email || 'G').charAt(0).toUpperCase()}
                          </div>
                        )}
                        <div className="min-w-0">
                          <p className="text-xs font-black text-slate-800 truncate leading-tight group-hover/btn:text-blue-600 transition-colors">
                            {savedGoogleAccount.displayName || 'Continue with Google'}
                          </p>
                          <p className="text-[10px] text-slate-400 font-semibold truncate leading-tight">
                            {savedGoogleAccount.email}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
                          <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                          <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                          <path fill="#FBBC05" d="M5.84 14.1c-.22-.66-.35-1.36-.35-2.1s.13-1.44.35-2.1V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.62z" />
                          <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
                        </svg>
                        <div className="w-6 h-6 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center group-hover/btn:bg-blue-600 group-hover/btn:text-white transition-colors">
                          <ArrowRight className="w-3.5 h-3.5 group-hover/btn:translate-x-0.5 transition-transform" />
                        </div>
                      </div>
                    </button>
                  </div>

                  <div className="relative my-6">
                    <div className="absolute inset-0 flex items-center">
                      <div className="w-full border-t border-slate-200/80" />
                    </div>
                    <div className="relative flex justify-center text-[10px] uppercase">
                      <span className="bg-white px-3 font-black tracking-wider text-slate-400">
                        Or Sign In With Password
                      </span>
                    </div>
                  </div>
                </div>
              )}

              <form onSubmit={handleInlineLogin} className="space-y-4">
                {/* Username / Email Input */}
                <div className="space-y-1.5 text-left">
                  <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-600">
                    Email Address
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                      <Mail className="w-4 h-4" />
                    </div>
                    <input
                      type="email"
                      required
                      placeholder="name@example.com"
                      value={loginEmail}
                      onChange={(e) => setLoginEmail(e.target.value)}
                      className="w-full pl-10 pr-4 py-2.5 bg-slate-50/70 border border-slate-200/90 rounded-xl text-slate-900 placeholder-slate-400 focus:bg-white focus:border-blue-600 focus:ring-2 focus:ring-blue-100 outline-none text-sm font-medium transition-all"
                    />
                  </div>
                </div>

                {/* Password Input */}
                <div className="space-y-1.5 text-left">
                  <div className="flex items-center justify-between">
                    <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-600">
                      Password
                    </label>
                  </div>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                      <Lock className="w-4 h-4" />
                    </div>
                    <input
                      type={showPassword ? "text" : "password"}
                      required
                      placeholder="********"
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      className="w-full pl-10 pr-12 py-2.5 bg-slate-50/70 border border-slate-200/90 rounded-xl text-slate-900 placeholder-slate-400 focus:bg-white focus:border-blue-600 focus:ring-2 focus:ring-blue-100 outline-none text-sm font-medium transition-all"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-600 transition-colors"
                    >
                      {showPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>

                {/* Error Display */}
                {loginError && (
                  <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-red-600 text-xs font-semibold text-left">
                    {loginError}
                  </div>
                )}

                {/* Submit button */}
                <button
                  type="submit"
                  disabled={isLoggingIn || isGoogleLoggingIn}
                  className="w-full mt-2 bg-[#1865F2] hover:bg-blue-700 text-white font-extrabold py-3 px-6 rounded-xl transition-all duration-200 text-sm flex items-center justify-center gap-2 shadow-md shadow-blue-500/25 hover:shadow-lg hover:shadow-blue-500/35 disabled:opacity-50 disabled:cursor-not-allowed group cursor-pointer"
                >
                  {isLoggingIn ? (
                    <svg className="animate-spin h-5 w-5 text-white" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                    </svg>
                  ) : (
                    <>
                      <span>Sign In with Email</span>
                      <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                    </>
                  )}
                </button>

                {/* Standard Google Sign-In Button if no account remembered */}
                {!savedGoogleAccount?.email && (
                  <>
                    {/* Divider */}
                    <div className="relative pt-3 pb-1">
                      <div className="absolute inset-0 flex items-center">
                        <div className="w-full border-t border-slate-200" />
                      </div>
                      <div className="relative flex justify-center text-[10px] uppercase">
                        <span className="bg-white/90 px-3 font-extrabold text-slate-400">
                          Or continue with
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={handleGoogleInlineLogin}
                      disabled={isLoggingIn || isGoogleLoggingIn}
                      className="w-full bg-white hover:bg-slate-50 border border-slate-200/90 text-slate-700 font-bold py-2.5 px-4 rounded-xl transition-all text-sm flex items-center justify-center gap-3 shadow-2xs hover:shadow-xs disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                    >
                      {isGoogleLoggingIn ? (
                        <div className="flex items-center justify-center gap-2">
                          <svg className="animate-spin h-4.5 w-4.5 text-slate-500" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                          </svg>
                          <span className="text-xs font-semibold text-slate-500">Signing in...</span>
                        </div>
                      ) : (
                        <>
                          <svg className="w-4.5 h-4.5 shrink-0" viewBox="0 0 24 24">
                            <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                            <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                            <path fill="#FBBC05" d="M5.84 14.1c-.22-.66-.35-1.36-.35-2.1s.13-1.44.35-2.1V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.62z" />
                            <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
                          </svg>
                          <span className="text-xs">Sign in with Google</span>
                        </>
                      )}
                    </button>
                  </>
                )}
              </form>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="relative overflow-hidden font-sans antialiased text-[#111827] bg-[#F8FAFC] min-h-screen pb-16">
        {/* Decorative Glow Elements */}
        <div className="absolute top-0 right-0 w-[40rem] h-[40rem] bg-gradient-to-br from-[#1E3A8A]/5 to-[#1865F2]/5 rounded-full blur-3xl pointer-events-none -z-10" />
        <div className="absolute bottom-10 left-0 w-[30rem] h-[30rem] bg-gradient-to-tr from-[#102A43]/5 to-[#1E3A8A]/5 rounded-full blur-3xl pointer-events-none -z-10" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16 lg:pt-8 space-y-6 animate-pulse">
          {/* Title Bar Skeleton */}
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center pb-5 border-b border-slate-100/80 gap-4">
            <div className="flex items-center gap-4 text-left w-full sm:w-auto">
              <div className="w-10 h-10 bg-slate-200 rounded-xl shrink-0" />
              <div className="space-y-2 w-full">
                <div className="h-3 bg-slate-200 rounded-md w-28" />
                <div className="h-7 bg-slate-200 rounded-lg w-48 sm:w-64" />
              </div>
            </div>
            <div className="flex items-center gap-2.5 w-full sm:w-auto justify-start sm:justify-end">
              <div className="h-10 bg-slate-200 rounded-xl w-24 sm:w-28" />
              <div className="h-10 bg-slate-200 rounded-xl w-32 sm:w-36" />
            </div>
          </div>

          {/* Top Cards Grid Skeleton */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {[1, 2].map((i) => (
              <div key={i} className="p-4 bg-white border border-slate-200/50 rounded-2xl flex items-center gap-4 shadow-sm">
                <div className="w-12 h-12 bg-slate-200 rounded-2xl shrink-0" />
                <div className="space-y-2 w-full min-w-0">
                  <div className="h-3 bg-slate-200 rounded-md w-1/3" />
                  <div className="h-4 bg-slate-200 rounded-md w-2/3" />
                </div>
              </div>
            ))}
          </div>

          {/* Overview Section Skeleton */}
          <div className="p-6 sm:p-8 bg-white/70 backdrop-blur-md border border-slate-200/50 rounded-3xl space-y-4 shadow-sm">
            <div className="h-6 bg-slate-200 rounded-lg w-32" />
            <div className="h-1 w-20 bg-slate-200 rounded-full" />
            <div className="space-y-3 pt-2">
              <div className="h-4 bg-slate-200 rounded-md w-full" />
              <div className="h-4 bg-slate-200 rounded-md w-11/12" />
              <div className="h-4 bg-slate-200 rounded-md w-4/5" />
            </div>
          </div>

          {/* Two-Column Section Skeleton */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-2">
            {/* Left Column: Timeline Moments */}
            <div className="lg:col-span-7 p-6 sm:p-8 bg-white/70 backdrop-blur-md border border-slate-200/50 rounded-3xl space-y-6 shadow-sm">
              <div className="pb-3 border-b border-slate-100">
                <div className="h-6 bg-slate-200 rounded-lg w-40" />
              </div>
              <div className="relative pl-6 border-l-2 border-slate-150 space-y-8 ml-4">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="relative space-y-3">
                    <span className="absolute -left-[2.15rem] top-1 bg-white border-2 border-slate-200 w-5 h-5 rounded-full" />
                    <div className="flex flex-wrap items-center gap-2">
                      <div className="h-5 bg-slate-200 rounded-md w-16" />
                      <div className="h-5 bg-slate-200 rounded-md w-20" />
                      <div className="h-4 bg-slate-200 rounded-md w-24" />
                    </div>
                    <div className="h-5 bg-slate-200 rounded-md w-2/3" />
                    <div className="h-3.5 bg-slate-200 rounded-md w-full" />
                    <div className="h-3.5 bg-slate-200 rounded-md w-11/12" />
                  </div>
                ))}
              </div>
            </div>

            {/* Right Column: Gallery Grid */}
            <div className="lg:col-span-5 p-6 sm:p-8 bg-white/70 backdrop-blur-md border border-slate-200/50 rounded-3xl space-y-6 shadow-sm">
              <div className="pb-3 border-b border-slate-100">
                <div className="h-6 bg-slate-200 rounded-lg w-32" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="space-y-2">
                    <div className="aspect-video bg-slate-200 rounded-2xl w-full" />
                    <div className="h-3 bg-slate-200 rounded-md w-2/3" />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F5F7FA] pb-16 relative overflow-hidden font-sans antialiased text-[#111827]">
      {/* Decorative Glow Elements */}
      <div className="absolute top-0 right-0 w-[40rem] h-[40rem] bg-gradient-to-br from-[#1E3A8A]/5 to-[#1865F2]/5 rounded-full blur-3xl pointer-events-none -z-10" />
      <div className="absolute bottom-10 left-0 w-[30rem] h-[30rem] bg-gradient-to-tr from-[#102A43]/5 to-[#1E3A8A]/5 rounded-full blur-3xl pointer-events-none -z-10" />

      {/* Main Content Container */}
      <div
        ref={printRef}
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 space-y-6 print:p-0 print:m-0"
      >
        {/* Weekly Header Details (Matching Daily Report preview style) */}
        <div className="pt-2 pb-5 text-left border-b border-slate-100/80 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-[#1865F2] uppercase tracking-widest">
              <span>Weekly Camp Report</span>
              <span className="text-slate-300">•</span>
              <span className="flex items-center gap-1 text-slate-500 font-extrabold normal-case">
                <Calendar className="w-3.5 h-3.5" />
                {formatDateDisplayLocal(weekRange.monday)} -{" "}
                {formatDateDisplayLocal(weekRange.friday)}
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-[#102A43] leading-tight">
              {(
                targetClass?.name ||
                targetClass?.camp_name ||
                compiledWeeklyReport?.camp_name ||
                compiledWeeklyReport?.class_name ||
                compiledWeeklyReport?.title ||
                activeWeekReports?.[0]?.className ||
                activeWeekReports?.[0]?.camp_name ||
                activeWeekReports?.[0]?.campName ||
                "Weekly Camp"
              ).replace(/\s+report$/i, "")}{" "}
              Report
              {(targetClass?.subject || compiledWeeklyReport?.subject) && (
                <span className="text-slate-400 font-semibold text-lg block sm:inline sm:ml-2">
                  — {targetClass?.subject || compiledWeeklyReport?.subject}
                </span>
              )}
            </h1>
          </div>
        </div>

        {/* Quick Summary Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {[
            {
              title: "Camp Duration",
              value: `${formatDateDisplayLocal(weekRange.monday)} - ${formatDateDisplayLocal(weekRange.friday)}`,
              desc: "Active instruction week",
              icon: Calendar,
              color: "text-amber-500",
              bg: "bg-amber-50",
            },
            {
              title: "Instructor Name",
              value: instructorNames,
              desc: "",
              icon: UserCheck,
              color: "text-emerald-500",
              bg: "bg-emerald-50",
            },
          ].map((item, idx) => (
            <Card
              key={idx}
              className="p-4 bg-white border border-slate-200/50 shadow-sm flex items-center gap-4 rounded-2xl"
            >
              {item.icon && (
                <div className={`${item.bg} p-3 rounded-2xl shrink-0`}>
                  <item.icon className={`w-6 h-6 ${item.color}`} />
                </div>
              )}
              <div className="text-left w-full min-w-0">
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest leading-none mb-1.5">
                  {item.title}
                </p>
                <p className="text-sm font-extrabold text-slate-800 truncate">
                  {item.value}
                </p>
                {item.desc && (
                  <p className="text-[10px] text-slate-400 mt-0.5 leading-none">
                    {item.desc}
                  </p>
                )}
              </div>
            </Card>
          ))}
        </div>

        {/* Weekly Overview Description Card */}
        <Card className="p-6 sm:p-8 space-y-4 bg-white/70 backdrop-blur-md border border-slate-200/50 relative overflow-hidden rounded-3xl shadow-xl shadow-slate-100/30">
          <div className="absolute top-0 right-0 w-24 h-24 bg-blue-500/5 rounded-full blur-2xl" />
          <div className="space-y-1.5 text-left">
            <h2 className="text-2xl font-black text-[#102A43]">Summary</h2>
          </div>
          <div className="h-1 w-20 bg-gradient-to-r from-[#1865F2] to-blue-500 rounded-full" />
          <p className="text-slate-700 text-sm sm:text-base leading-relaxed font-medium text-left whitespace-pre-line pt-2">
            {compiledWeeklyReport ? (
              compiledWeeklyReport.summary
            ) : (
              <span className="text-slate-400 italic font-medium">
                No summary available for this week.
              </span>
            )}
          </p>
        </Card>

        {/* Layout Row: Daily Timeline & Spotlight Gallery */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-2">
          {/* Daily Highlights Tracker (Matches Highlights Timeline design of daily report) */}
          <div className="lg:col-span-7 flex flex-col">
            <Card className="p-6 sm:p-8 bg-white/70 backdrop-blur-md border border-slate-200/50 space-y-6 rounded-3xl shadow-xl shadow-slate-100/30 flex-1 flex flex-col justify-start">
              <div className="text-left pb-3 border-b border-slate-100">
                <h3 className="text-xl font-black text-[#102A43]">
                  Camp Highlights
                </h3>
              </div>

              {isLoading ? (
                <div className="py-12 text-center text-slate-400 font-medium">
                  Loading highlights...
                </div>
              ) : weeklyHighlights.length === 0 ? (
                <div className="text-center py-10">
                  <Calendar className="w-8 h-8 text-slate-200 mx-auto mb-2" />
                  <p className="text-xs font-bold text-slate-400">
                    No logs for this week
                  </p>
                  <p className="text-xs text-slate-350 mt-0.5">
                    Daily updates filled by the teacher will show up here.
                  </p>
                </div>
              ) : (
                <div className="relative pl-6 border-l-2 border-slate-150 space-y-6 text-left ml-4">
                  {weeklyHighlights.map((hl, index) => {
                    const weekdayName = new Date(
                      hl.date + "T00:00:00Z"
                    ).toLocaleDateString("en-US", {
                      weekday: "long",
                      timeZone: "UTC",
                    });
                    return (
                      <motion.div
                        key={index}
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: index * 0.15 }}
                        className="relative space-y-2 group"
                      >
                        {/* Timeline dot */}
                        <span className="absolute -left-[2.15rem] top-1 bg-white border-2 border-[#1E3A8A] w-5 h-5 rounded-full flex items-center justify-center shadow-xs transition-all duration-300 group-hover:scale-110">
                          <span className="w-1.5 h-1.5 rounded-full bg-[#1E3A8A]" />
                        </span>

                        <div className="flex flex-wrap items-baseline gap-2">
                          <span className="text-xs font-bold bg-[#1E3A8A]/10 text-[#1E3A8A] px-2 py-0.5 rounded-md">
                            {weekdayName}
                          </span>
                          <span className="text-[10px] font-bold bg-[#1E3A8A]/5 text-[#1E3A8A]/80 border border-[#1E3A8A]/10 px-1.5 py-0.5 rounded-md">
                            {hl.time}
                          </span>
                          <span className="text-[10px] text-slate-400 font-semibold">
                            {formatDateDisplayLocal(hl.date)}
                          </span>
                          <h4 className="font-extrabold text-[#102A43] text-sm group-hover:text-[#1865F2] transition-colors ml-1">
                            {hl.subject}
                          </h4>
                        </div>
                        <p className="text-xs text-slate-550 leading-relaxed font-medium max-w-2xl pl-0.5">
                          {hl.learned}
                        </p>

                        {/* Insight / Achievement */}
                        {hl.achievement && (
                          <div className="flex items-start gap-1.5 text-[10px] pt-1.5 mt-1 border-t border-slate-100/60 max-w-2xl pl-0.5">
                            <Sparkles className="w-3.5 h-3.5 text-amber-500 shrink-0 mt-0.5" />
                            <p className="text-slate-450 font-medium">
                              <strong className="text-slate-505 font-bold">
                                Insight:
                              </strong>{" "}
                              {hl.achievement}
                            </p>
                          </div>
                        )}
                      </motion.div>
                    );
                  })}
                </div>
              )}
            </Card>
          </div>

          {/* Premium Spotlight Photo Gallery (Right Column) */}
          <div className="lg:col-span-5 flex flex-col">
            <Card className="p-6 sm:p-8 bg-white/70 backdrop-blur-md border border-slate-200/50 space-y-6 rounded-3xl shadow-xl shadow-slate-100/30 flex-1 flex flex-col justify-start">
              <div className="text-left pb-3 border-b border-slate-100">
                <h3 className="text-xl font-black text-[#102A43]">Moments</h3>
              </div>

              <div className="grid grid-cols-2 gap-3.5">
                {/* Highlight Featured Large Image */}
                {spotlightPhotos[0] && (
                  <div
                    className="col-span-2 relative aspect-[16/10] rounded-2xl overflow-hidden shadow-sm group cursor-pointer border border-slate-200/60"
                    onClick={() => setActivePhoto(spotlightPhotos[0])}
                  >
                    <img
                      src={spotlightPhotos[0].url}
                      alt={spotlightPhotos[0].caption}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/80 to-transparent p-3.5 text-left">
                      <p className="text-xs sm:text-sm text-white font-extrabold truncate">
                        {spotlightPhotos[0].caption}
                      </p>
                    </div>
                    <div className="absolute top-3 right-3 flex items-center gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          downloadSingleImage(spotlightPhotos[0].url, `moment_1.jpg`);
                        }}
                        className="w-8 h-8 rounded-xl bg-black/40 hover:bg-black/70 backdrop-blur-md flex items-center justify-center text-white border-0 cursor-pointer transition-all"
                        title="Download Image"
                      >
                        <Download className="w-4 h-4" />
                      </button>
                      <div className="w-8 h-8 rounded-xl bg-white/20 backdrop-blur-md flex items-center justify-center text-white">
                        <Maximize2 className="w-4 h-4" />
                      </div>
                    </div>
                  </div>
                )}

                {/* Remaining Small Images */}
                {spotlightPhotos.slice(1).map((photo, i) => (
                  <div
                    key={i}
                    className="relative aspect-square rounded-xl overflow-hidden shadow-sm group cursor-pointer border border-slate-200/60 bg-slate-50"
                    onClick={() => setActivePhoto(photo)}
                  >
                    <img
                      src={photo.url}
                      alt={photo.caption}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/85 to-transparent p-2 text-left">
                      <p className="text-[10px] text-white font-extrabold truncate">
                        {photo.caption}
                      </p>
                    </div>
                    <div className="absolute top-2 right-2 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          downloadSingleImage(photo.url, `moment_${i + 2}.jpg`);
                        }}
                        className="w-6 h-6 rounded-lg bg-black/40 hover:bg-black/70 backdrop-blur-md flex items-center justify-center text-white border-0 cursor-pointer transition-all"
                        title="Download Image"
                      >
                        <Download className="w-3.5 h-3.5" />
                      </button>
                      <div className="w-6 h-6 rounded-lg bg-white/25 backdrop-blur-md flex items-center justify-center text-white">
                        <Maximize2 className="w-3.5 h-3.5" />
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <p className="text-[10px] text-slate-400 font-semibold text-center italic mt-2">
                Click any moment picture to enlarge
              </p>
            </Card>
          </div>
        </div>

        {/* Camp Videos Grid */}
        {compiledWeeklyReport?.youtube_urls && compiledWeeklyReport.youtube_urls.filter(getYouTubeEmbedUrl).length > 0 && (
          <div className="max-w-7xl mx-auto mt-8">
            <Card className="p-6 sm:p-8 bg-white/70 backdrop-blur-md border border-slate-200/50 space-y-6 rounded-3xl shadow-xl shadow-slate-100/30 text-left">
              <div className="text-left pb-3 border-b border-slate-100">
                <h3 className="text-xl font-black text-[#102A43]">
                  Camp Videos
                </h3>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {compiledWeeklyReport.youtube_urls
                  .filter(getYouTubeEmbedUrl)
                  .map((url, idx) => (
                    <div key={idx} className="relative aspect-video w-full rounded-2xl overflow-hidden shadow-md border border-slate-200 bg-slate-900">
                      <iframe
                        src={getYouTubeEmbedUrl(url)}
                        title={`Camp Video Highlight ${idx + 1}`}
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                        className="absolute inset-0 w-full h-full border-0"
                      />
                    </div>
                  ))}
              </div>
            </Card>
          </div>
        )}

        {/* Downloadable PDF Files & Resources Section */}
        {(() => {
          const pdfList = [
            ...(compiledWeeklyReport?.pdf_files || []),
            ...(compiledWeeklyReport?.attachments || []),
            ...(activeWeekReports || []).flatMap(r => r.parentCommunication?.pdf_files || r.pdf_files || r.homework?.attachments || [])
          ];
          if (pdfList.length === 0) return null;
          const uniquePdfs = Array.from(new Map(pdfList.map(item => [typeof item === 'string' ? item : item.url || item.name, item])).values());

          return (
            <div className="space-y-4 pt-6 text-left">
              <div className="flex items-center justify-between pb-3 border-b border-slate-200/60">
                <div className="flex items-center gap-2">
                  <div className="p-1 bg-[#1865F2]/10 text-[#1865F2] rounded-lg">
                    <FileText className="w-4 h-4" />
                  </div>
                  <h2 className="text-xl font-black text-[#102A43]">
                    Downloadable Resources & Files
                  </h2>
                </div>
              </div>
              <Card className="p-6 bg-white border border-slate-200/80 rounded-2xl shadow-xs text-left">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {uniquePdfs.map((fileObj, idx) => {
                    const fileName = typeof fileObj === 'string' ? fileObj.split('/').pop() || `Weekly Resource ${idx + 1}` : (fileObj.name || `Weekly Resource ${idx + 1}`);
                    const fileUrl = typeof fileObj === 'string' ? fileObj : fileObj.url;
                    return (
                      <div
                        key={idx}
                        className="p-3.5 bg-slate-50/80 border border-slate-200/80 rounded-xl flex items-center justify-between gap-3 shadow-3xs hover:bg-slate-100/90 transition-all"
                      >
                        <div className="flex items-center gap-2.5 min-w-0 flex-1">
                          <div className="w-9 h-9 rounded-xl bg-rose-500/10 border border-rose-200 text-rose-600 flex items-center justify-center shrink-0 font-black text-xs">
                            FILE
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-bold text-slate-800 truncate" title={fileName}>
                              {fileName}
                            </p>
                            <span className="text-[9.5px] font-semibold text-slate-400 block uppercase tracking-wider">
                              Class Document
                            </span>
                          </div>
                        </div>
                        <a
                          href={fileUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-3 py-1.5 bg-[#1865F2] hover:bg-blue-600 text-white rounded-lg text-[10.5px] font-extrabold transition-all shadow-3xs flex items-center gap-1 shrink-0"
                        >
                          <span>View</span>
                          <Download className="w-3 h-3" />
                        </a>
                      </div>
                    );
                  })}
                </div>
              </Card>
            </div>
          );
        })()}

        {/* Next Camp Updates & Outlook Section */}
        {(() => {
          const hasNextCampDate = !!(
            compiledWeeklyReport && compiledWeeklyReport.next_camp_date
          );
          const hasWhatsComingNext = !!(
            compiledWeeklyReport && compiledWeeklyReport.whats_coming_next?.trim()
          );

          if (!hasNextCampDate && !hasWhatsComingNext) return null;

          return (
            <div className="space-y-4 pt-6 text-left">
              <div className="flex items-center justify-between pb-3 border-b border-slate-200/60">
                <h2 className="text-xl font-black text-[#102A43]">
                  Next Camp Update
                </h2>
              </div>
              <Card className="p-6 bg-white border border-slate-200/80 rounded-2xl flex flex-col lg:flex-row lg:items-start justify-between hover:border-[#1865F2]/40 hover:shadow-md hover:shadow-slate-100/40 transition-all duration-200 group text-left gap-6">
                <div className="flex flex-col md:flex-row items-start min-w-0 flex-1 gap-4">
                  {hasNextCampDate &&
                    (() => {
                      let nextDate;
                      try {
                        nextDate = new Date(
                          compiledWeeklyReport.next_camp_date + "T12:00:00"
                        );
                      } catch {
                        return null;
                      }
                      return (
                        <div className="flex flex-col items-center justify-center w-14 h-14 bg-indigo-50 border border-indigo-100 rounded-2xl shrink-0 group-hover:bg-indigo-100/50 group-hover:border-indigo-200 transition-colors">
                          <span className="text-[10px] font-black text-indigo-500 uppercase tracking-wider leading-none">
                            {nextDate.toLocaleDateString("en-US", {
                              weekday: "short",
                            })}
                          </span>
                          <span className="text-base font-black text-[#102A43] leading-none mt-1">
                            {nextDate.getDate()}
                          </span>
                        </div>
                      );
                    })()}

                  {hasWhatsComingNext && (
                    <div className="min-w-0 flex-1 space-y-2">
                      <h3 className="text-base font-black text-[#102A43] leading-tight">
                        What's Coming Next
                      </h3>
                      <p className="text-sm text-slate-655 leading-relaxed font-medium">
                        {compiledWeeklyReport.whats_coming_next}
                      </p>
                    </div>
                  )}
                </div>
              </Card>
            </div>
          );
        })()}

        {/* STEM Camps Promo Banner (Above Camp Reports) */}
        <div className="pt-2">
          <div className="bg-gradient-to-r from-blue-50/80 via-white to-blue-50/90 border border-blue-200/90 rounded-full px-5 sm:px-8 py-3.5 shadow-sm hover:shadow-md hover:border-blue-300 transition-all duration-300 flex items-center justify-between gap-4 flex-wrap sm:flex-nowrap">
            <div className="flex items-center gap-3.5 min-w-0">
              <img
                src={codieHighLogo}
                alt="Codie High Logo"
                className="w-12 h-12 sm:w-14 sm:h-14 object-contain shrink-0"
              />
              <span className="text-sm sm:text-base font-extrabold text-slate-800 tracking-tight">
                Looking for cool STEM camps next week?
              </span>
            </div>

            <button
              type="button"
              onClick={() => setShowPromoModal(true)}
              className="group shrink-0 inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#1865F2] hover:bg-blue-600 text-white font-extrabold text-xs sm:text-sm shadow-md hover:scale-105 active:scale-95 transition-all cursor-pointer border-0"
            >
              <span>Check out here</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
            </button>
          </div>
        </div>

        {/* Created Daily Reports Section */}
        <div className="space-y-6 pt-6 text-left">
          <div className="flex items-center justify-between pb-3 border-b border-slate-200/60">
            <h2 className="text-xl font-black text-[#102A43]">Camp Reports</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {activeWeekReports.length === 0 ? (
              <div className="col-span-2 text-center py-10 bg-white border border-slate-200/80 rounded-2xl">
                <p className="text-xs font-bold text-slate-400">
                  No reports found for this camp.
                </p>
              </div>
            ) : (
              activeWeekReports.map((report, idx) => {
                const dateStr = report.report_date || report.date;
                const isParentView = needsVerification;
                const viewLink = isParentView
                  ? `/activity/${campId}/${dateStr}`
                  : `/teacher/camp-report/preview/camp/${dateStr}?campId=${campId}&preview=true`;
                const reportDate = new Date(dateStr + "T00:00:00Z");
                return (
                  <motion.div
                    key={idx}
                    whileHover={{ x: 4 }}
                    transition={{ type: "spring", stiffness: 300, damping: 25 }}
                    className="cursor-pointer"
                    onClick={() => window.open(viewLink, "_blank")}
                  >
                    <Card className="p-4 bg-white border border-slate-200/80 rounded-2xl flex items-center justify-between hover:border-[#1865F2]/40 hover:shadow-md hover:shadow-slate-100/40 transition-all duration-200 group text-left">
                      <div className="flex items-center min-w-0 flex-1">
                        <div className="flex flex-col items-center justify-center w-12 h-12 bg-slate-50 border border-slate-150/60 rounded-xl shrink-0 group-hover:bg-blue-50/50 group-hover:border-blue-100 transition-colors">
                          <span className="text-[9px] font-black text-slate-400 uppercase tracking-wider leading-none">
                            {reportDate.toLocaleDateString("en-US", {
                              weekday: "short",
                              timeZone: "UTC",
                            })}
                          </span>
                          <span className="text-sm font-black text-[#102A43] leading-none mt-1">
                            {reportDate.getUTCDate()}
                          </span>
                        </div>

                        <div className="ml-4 min-w-0 flex-1 space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="text-[10px] text-slate-400 font-bold">
                              {formatDateDisplayLocal(dateStr)}
                            </span>
                          </div>
                          <h4 className="text-sm font-black text-[#102A43] leading-tight truncate group-hover:text-[#1865F2] transition-colors pr-6">
                            {report.subject}
                          </h4>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0 ml-4">
                        {(() => {
                          const stat = compiledWeeklyReport?.daily_report_stats?.find(
                            (s) =>
                              String(s.report_date) === String(dateStr) ||
                              String(s.report_id) === String(report.report_id || report.id)
                          );
                          const watchedCount = report.watched_count ?? stat?.watched_count ?? 0;
                          const totalMembers =
                            report.total_members ||
                            stat?.total_members ||
                            compiledWeeklyReport?.total_members_count ||
                            targetClass?.total_members_count ||
                            targetClass?.students?.length ||
                            4;

                          return (
                            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-extrabold bg-blue-50/90 text-[#1865F2] border border-blue-150 shadow-2xs">
                              <Eye className="w-3 h-3 text-[#1865F2]" />
                              <span>
                                {watchedCount} / {totalMembers} Viewed
                              </span>
                            </span>
                          );
                        })()}
                        <div className="w-8 h-8 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-center text-slate-550 transition-all duration-200 group-hover:bg-[#1865F2] group-hover:border-transparent group-hover:text-white group-hover:scale-105 shadow-3xs">
                          <ArrowRight className="w-4 h-4" />
                        </div>
                      </div>
                    </Card>
                  </motion.div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* Image Lightbox Overlay Modal */}
      <AnimatePresence>
        {activePhoto && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-slate-955/90 backdrop-blur-md flex items-center justify-center p-4"
            onClick={() => setActivePhoto(null)}
          >
            <div className="absolute top-6 right-6 flex items-center gap-2">
              <button
                type="button"
                onClick={() => downloadSingleImage(activePhoto.url, "camp_moment.jpg")}
                className="h-10 px-4 rounded-2xl bg-white/10 hover:bg-white/20 text-white font-extrabold text-xs flex items-center gap-2 transition-all border-0 cursor-pointer backdrop-blur-md"
                title="Download Image"
              >
                <Download className="w-4 h-4" />
                Download
              </button>
              <button
                type="button"
                onClick={() => setActivePhoto(null)}
                className="w-10 h-10 rounded-2xl bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-all border-0 cursor-pointer backdrop-blur-md"
                title="Close"
              >
                <X className="w-6 h-6" />
              </button>
            </div>
            <motion.div
              initial={{ scale: 0.95, y: 15 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 15 }}
              className="max-w-4xl w-full max-h-[85vh] flex flex-col items-center"
              onClick={(e) => e.stopPropagation()}
            >
              <img
                src={activePhoto.url}
                alt={activePhoto.caption}
                className="max-w-full max-h-[75vh] object-contain rounded-2xl shadow-2xl"
              />
              <div className="flex flex-col items-center gap-3 mt-4">
                {activePhoto.caption && (
                  <p className="text-white font-bold text-sm text-center max-w-xl">
                    {activePhoto.caption}
                  </p>
                )}
                <button
                  type="button"
                  onClick={() => downloadSingleImage(activePhoto.url, "camp_moment.jpg")}
                  className="px-5 py-2 rounded-xl bg-[#1865F2] hover:bg-blue-600 text-white font-black text-xs flex items-center gap-2 transition-all border-0 cursor-pointer shadow-lg"
                >
                  <Download className="w-4 h-4" />
                  Download Image
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Special Offer Promo Image Modal */}
      <AnimatePresence>
        {showPromoModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[9999] bg-black/90 backdrop-blur-md flex flex-col items-center justify-center p-2 sm:p-4"
            onClick={() => setShowPromoModal(false)}
          >
            <div className="absolute top-4 right-4 sm:top-6 sm:right-6 z-10">
              <button
                type="button"
                onClick={() => setShowPromoModal(false)}
                className="text-white bg-white/10 hover:bg-white/20 border border-white/20 px-4 py-2 rounded-full font-bold text-xs flex items-center gap-2 transition-all cursor-pointer backdrop-blur-md shadow-lg"
              >
                <X className="w-4 h-4" />
                Close
              </button>
            </div>

            {(() => {
              const customBanner = (
                compiledWeeklyReport?.banner_image_url ||
                compiledWeeklyReport?.bannerImageUrl ||
                activeWeekReports?.[0]?.banner_image_url ||
                ""
              );

              const campusNameStr = (
                compiledWeeklyReport?.campus_name ||
                compiledWeeklyReport?.campusName ||
                compiledWeeklyReport?.campus_slug ||
                compiledWeeklyReport?.camp?.campus?.campus_name ||
                targetClass?.campus_name ||
                targetClass?.campusName ||
                targetClass?.campus_slug ||
                activeWeekReports?.[0]?.campus_name ||
                activeWeekReports?.[0]?.campusName ||
                sessionStorage.getItem("activeCampusName") ||
                ""
              ).toLowerCase();

              const isSammamish = campusNameStr.includes("sammamish");
              const isBothell = campusNameStr.includes("bothell");

              let promoImg = customBanner || lynwoodImg;
              let promoLink = "https://levelUpschool.com/lynnwood/camps/";
              let campusTitle = "Lynnwood";

              if (isBothell) {
                promoImg = customBanner || bothellImg;
                promoLink = "https://levelUpschool.com/lynnwood/camps/";
                campusTitle = "Bothell";
              } else if (isSammamish) {
                promoImg = customBanner || sammaishImg;
                promoLink = "https://levelUpschool.com/sammamish/camps/";
                campusTitle = "Sammamish";
              }

              return (
                <div
                  className="relative max-w-[95vw] max-h-[92vh] flex items-center justify-center"
                  onClick={(e) => e.stopPropagation()}
                >
                  <a
                    href={promoLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block relative overflow-hidden rounded-2xl sm:rounded-3xl border border-white/20 shadow-2xl transition-transform hover:scale-[1.005]"
                  >
                    <img
                      src={promoImg}
                      alt={`${campusTitle} Camps Special Offer`}
                      className="w-full max-w-[95vw] h-auto max-h-[90vh] object-contain rounded-2xl sm:rounded-3xl cursor-pointer"
                    />
                  </a>
                </div>
              );
            })()}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
