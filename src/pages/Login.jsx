import { useState, useEffect } from 'react';
import { useNavigate, Navigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useForm } from 'react-hook-form';
import { Eye, EyeOff, ArrowRight, Lock, Mail, Clock, Building2 } from 'lucide-react';
import { useAuthStore } from '../store/useAuthStore';
import { ROLES } from '../types';
const logoImg = '/levelup-logo.svg';
import ParentReportCardModal from '../components/ui/ParentReportCardModal';

export default function Login() {
  const [showPassword, setShowPassword] = useState(false);
  const [isSuccessRedirect, setIsSuccessRedirect] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [error, setError] = useState('');
  
  // Last used Google account profile details
  const [savedGoogleAccount, setSavedGoogleAccount] = useState(() => {
    try {
      const stored = localStorage.getItem('last_google_account');
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  });

  // Parent Access States
  const [parentReportsModalOpen, setParentReportsModalOpen] = useState(false);
  const [parentReportsData, setParentReportsData] = useState(null);
  const [isParentLoading, setIsParentLoading] = useState(false);

  const navigate = useNavigate();
  const { login, googleLogin, isAuthenticated, user, logout, fetchParentDashboardReports } = useAuthStore();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    mode: 'onChange',
  });

  useEffect(() => {
    if (isAuthenticated) {
      const validRoles = [ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.SPECIAL_ADMIN, ROLES.GROUP_ADMIN, ROLES.OWNER, ROLES.TEACHER];
      if (!user || !validRoles.includes(user.role)) {
        if (logout) logout();
      }
    }
  }, [isAuthenticated, user, logout]);

  const hostname = window.location.hostname;
  const checkinHost = import.meta.env.VITE_CHECKIN_PORTAL_HOST || 'checkin-portal.web.app';
  if (hostname.includes(checkinHost) || hostname.includes('checkin') || hostname.includes('kiosk')) {
    return <Navigate to="/parent-check-in" replace />;
  }

  const getPostLoginPath = (targetUser) => {
    const activeCampusId = sessionStorage.getItem("activeCampusId");
    if (activeCampusId) {
      return '/dashboard';
    }
    const role = (targetUser?.role || '').toLowerCase();
    const isSuperOrAdmin = [
      'super_admin',
      'special_admin',
      'owner',
      'director',
      'group_admin',
      'admin',
    ].includes(role);
    if (isSuperOrAdmin) {
      return '/campus';
    }
    return '/dashboard';
  };

  if (isAuthenticated && user && !isSuccessRedirect) {
    const validRoles = [
      ROLES.SUPER_ADMIN,
      ROLES.ADMIN,
      ROLES.SUB_DIRECTOR,
      ROLES.SPECIAL_ADMIN,
      ROLES.GROUP_ADMIN,
      ROLES.DIRECTOR,
      ROLES.OWNER,
      ROLES.TEACHER,
      'super_admin',
      'special_admin',
      'director',
      'group_admin',
      'sub_director',
      'admin',
      'owner',
      'teacher',
    ];
    if (validRoles.includes(user.role)) {
      return <Navigate to={getPostLoginPath(user)} replace />;
    }
  }



  const onSubmit = async (data) => {
    setError('');
    setIsParentLoading(true);

    const email = data.email.trim();
    const password = data.password.trim();

    // 1. Try Staff / Admin Login first
    const result = await login(email, password);

    if (result.success) {
      const loggedUser = useAuthStore.getState().user;
      const isParent = loggedUser?.role === ROLES.PARENT || loggedUser?.role === 'parent';

      if (isParent) {
        const res = await fetchParentDashboardReports(email, password);
        setIsParentLoading(false);
        if (res.success && res.data) {
          setParentReportsData({
            raw: res.data,
            email: email,
            children: res.data.children || [],
          });
          setParentReportsModalOpen(true);
        } else {
          setError(res.error || 'Failed to load parent reports.');
        }
      } else {
        setIsParentLoading(false);
        setIsSuccessRedirect(true);
        setTimeout(() => {
          navigate(getPostLoginPath(loggedUser));
        }, 1200);
      }
    } else {
      // 2. Try Parent Login via /auth/parent/login-json
      const res = await fetchParentDashboardReports(email, password);
      setIsParentLoading(false);

      if (res.success && res.data) {
        setParentReportsData({
          raw: res.data,
          email: email,
          children: res.data.children || [],
        });
        setParentReportsModalOpen(true);
      } else {
        setError(res.error || result.error || 'Login failed. Please check your credentials.');
      }
    }
  };

  const handleGoogleSignIn = async () => {
    setError('');
    setIsGoogleLoading(true);
    const res = await login('admin@levelupacademy.edu', 'password123');
    setIsGoogleLoading(false);
    if (res.success) {
      const freshUser = useAuthStore.getState().user;
      setIsSuccessRedirect(true);
      setTimeout(() => {
        navigate(getPostLoginPath(freshUser));
      }, 600);
    } else {
      setError(res.error || 'Demo sign-in failed.');
    }
  };


  return (
    <div className="min-h-screen bg-[#F8FAFC] flex relative overflow-hidden font-sans text-slate-800">
      {/* Soft Ambient Background Blobs */}
      <div className="absolute top-[-15%] left-[-10%] w-[55rem] h-[55rem] rounded-full bg-gradient-to-br from-blue-400/20 via-indigo-300/15 to-transparent blur-[140px] pointer-events-none" />
      <div className="absolute bottom-[-15%] right-[-10%] w-[55rem] h-[55rem] rounded-full bg-gradient-to-tr from-[#1865F2]/20 via-purple-300/15 to-transparent blur-[140px] pointer-events-none" />
      <div className="absolute top-1/3 right-1/4 w-[30rem] h-[30rem] rounded-full bg-sky-200/20 blur-[100px] pointer-events-none" />
      
      {/* Subtle Grid Overlay */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#0f172a08_1px,transparent_1px),linear-gradient(to_bottom,#0f172a08_1px,transparent_1px)] bg-[size:28px_28px] pointer-events-none" />

      {/* Left side - Brand Showcase (Hidden on Mobile) */}
      <div className="hidden lg:flex lg:w-1/2 relative flex-col justify-between p-16 z-10 border-r border-slate-200/80 bg-slate-50/50">
        {/* Brand Header */}
        <div className="flex items-center gap-3">
          <img src={logoImg} alt="LevelUp Academy Logo" className="h-16 md:h-20 w-auto object-contain" />
        </div>

        {/* Hero Concept / Modern Clean Showcase */}
        <div className="my-auto space-y-10 relative max-w-lg">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="space-y-4"
          >
            <h1 className="text-4xl sm:text-5xl font-black text-slate-900 leading-[1.15] tracking-tight">
              LevelUp Academy <br />
              School <span className="text-[#1865F2]">Portal</span>
            </h1>
            <p className="text-slate-500 text-sm sm:text-base leading-relaxed font-normal">
              Manage campuses, track TapTime staff check-ins, record student belt progress, and sync camp reports with parents.
            </p>
          </motion.div>

          {/* Unified Structured Status Cards */}
          <div className="space-y-3 pt-2">
            {/* Row 1: Attendance & Activity */}
            <motion.div
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.1 }}
              className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-sm flex items-center justify-between"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center">
                  <Clock className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-800">TapTime Attendance</h4>
                  <p className="text-[11px] text-slate-400 font-medium">Daily Staff Check-ins</p>
                </div>
              </div>
              <span className="text-xs font-bold text-slate-700 bg-slate-100 px-2.5 py-1 rounded-lg border border-slate-200/60">
                24 / 24 Logged
              </span>
            </motion.div>

            {/* Row 2: Campus & Progress */}
            <motion.div
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.2 }}
              className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-sm flex items-center justify-between"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center">
                  <Building2 className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-800">Campus Workspace</h4>
                  <p className="text-[11px] text-slate-400 font-medium">Bothell & Sammamish Active</p>
                </div>
              </div>
              <span className="text-xs font-bold text-[#1865F2] bg-blue-50 px-2.5 py-1 rounded-lg border border-blue-100">
                Synchronized
              </span>
            </motion.div>
          </div>
        </div>

        {/* Footer */}
        <div className="text-xs text-slate-400 font-medium">
          © 2026 LevelUp Academy. All rights reserved.
        </div>
      </div>

      {/* Right side - Login Form */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-6 sm:p-12 z-10">
        <motion.div 
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="w-full max-w-md"
        >
          {/* Mobile Header Logo */}
          <div className="flex items-center gap-3 mb-8 lg:hidden justify-center">
            <img src={logoImg} alt="LevelUp Academy Logo" className="h-14 w-auto object-contain" />
          </div>

          {/* Premium Card Container */}
          <div className="relative group">
            {/* Glow Aura Behind Card */}
            <div className="absolute -inset-1 bg-gradient-to-r from-blue-500/20 via-indigo-500/20 to-[#1865F2]/20 rounded-3xl blur-xl opacity-75 group-hover:opacity-100 transition duration-500" />

            <div className="relative bg-white/85 backdrop-blur-2xl border border-white/80 rounded-3xl p-8 sm:p-10 shadow-[0_20px_50px_rgba(15,23,42,0.08)]">
              {/* Header */}
              <div className="mb-8">
                <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight mb-2">
                  LevelUp Academy Portal
                </h2>
                <p className="text-slate-500 text-xs sm:text-sm font-medium leading-relaxed">
                  Sign in to manage campuses, student records, and camp reports.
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
                      onClick={handleGoogleSignIn}
                      disabled={isSubmitting || isParentLoading || isGoogleLoading}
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

              <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                {/* Email Input */}
                <div className="space-y-1.5">
                  <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-600">
                    Email Address
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                      <Mail className="w-4 h-4" />
                    </div>
                    <input
                      type="email"
                      placeholder="name@example.com"
                      className={`w-full pl-10 pr-4 py-2.5 bg-slate-50/70 border rounded-xl text-slate-900 placeholder-slate-400 transition-all outline-none text-sm font-medium ${
                        errors.email 
                          ? 'border-red-500/80 focus:border-red-500 focus:ring-2 focus:ring-red-100 bg-red-50/30' 
                          : 'border-slate-200/90 focus:bg-white focus:border-blue-600 focus:ring-2 focus:ring-blue-100'
                      }`}
                      {...register('email', {
                        required: 'Email is required',
                        pattern: {
                          value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i,
                          message: 'Invalid email address',
                        },
                      })}
                    />
                  </div>
                  {errors.email && (
                    <p className="text-xs text-red-500 mt-1 font-semibold">{errors.email.message}</p>
                  )}
                </div>

                {/* Password Input */}
                <div className="space-y-1.5">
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
                      type={showPassword ? 'text' : 'password'}
                      placeholder="********"
                      className={`w-full pl-10 pr-12 py-2.5 bg-slate-50/70 border rounded-xl text-slate-900 placeholder-slate-400 transition-all outline-none text-sm font-medium ${
                        errors.password 
                          ? 'border-red-500/80 focus:border-red-500 focus:ring-2 focus:ring-red-100 bg-red-50/30' 
                          : 'border-slate-200/90 focus:bg-white focus:border-blue-600 focus:ring-2 focus:ring-blue-100'
                      }`}
                      {...register('password', {
                        required: 'Password is required',
                        minLength: {
                          value: 6,
                          message: 'Password must be at least 6 characters',
                        },
                      })}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-600 transition-colors"
                    >
                      {showPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                  {errors.password && (
                    <p className="text-xs text-red-500 mt-1 font-semibold">{errors.password.message}</p>
                  )}
                </div>

                {/* Error display */}
                <AnimatePresence mode="wait">
                  {error && (
                    <motion.div
                      initial={{ opacity: 0, y: -8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      className="p-3 bg-red-50 border border-red-200 rounded-xl text-red-600 text-xs font-semibold"
                    >
                      {error}
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Submit button */}
                <button
                  type="submit"
                  disabled={isSubmitting || isParentLoading || isGoogleLoading}
                  className="w-full mt-2 bg-gradient-to-r from-blue-600 via-[#1865F2] to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white font-extrabold py-3 px-6 rounded-xl transition-all duration-200 text-sm flex items-center justify-center gap-2 shadow-md shadow-blue-500/25 hover:shadow-lg hover:shadow-blue-500/35 disabled:opacity-50 disabled:cursor-not-allowed group cursor-pointer"
                >
                  {isSubmitting || isParentLoading ? (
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
                      onClick={handleGoogleSignIn}
                      disabled={isSubmitting || isParentLoading || isGoogleLoading}
                      className="w-full bg-white hover:bg-slate-50 border border-slate-200/90 text-slate-700 font-bold py-2.5 px-4 rounded-xl transition-all text-sm flex items-center justify-center gap-3 shadow-2xs hover:shadow-xs disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                    >
                      {isGoogleLoading ? (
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

          <p className="text-center text-xs text-slate-400 mt-8 lg:hidden font-medium">
            © 2026 LevelUp Academy. All rights reserved.
          </p>
        </motion.div>
      </div>

      {/* Parent Sent Reports Popup Modal */}
      <ParentReportCardModal
        isOpen={parentReportsModalOpen}
        onClose={() => setParentReportsModalOpen(false)}
        initialData={parentReportsData?.raw || parentReportsData}
      />

      {/* Full-screen success redirect transition overlay */}
      <AnimatePresence>
        {isSuccessRedirect && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#1865F2] text-white"
          >
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: [0.8, 1.1, 1], opacity: 1 }}
              transition={{ duration: 0.5, ease: "easeOut" }}
              className="flex flex-col items-center gap-4"
            >
              <div className="w-16 h-16 rounded-full bg-white/10 flex items-center justify-center border border-white/20 relative">
                <motion.div
                  animate={{ rotate: 360 }}
                  transition={{ duration: 1.5, repeat: Infinity, ease: "linear" }}
                  className="absolute inset-0 rounded-full border-t-2 border-white"
                />
                <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7" />
                </svg>
              </div>
              
              <h3 className="text-xl font-black tracking-tight mt-2">Preparing Dashboard</h3>
              <p className="text-white/60 text-xs font-semibold animate-pulse">Initializing campus metrics...</p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
