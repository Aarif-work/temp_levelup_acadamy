import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { FileQuestion, ArrowLeft } from 'lucide-react';
import { Button } from '../components/ui/Button';

export default function NotFound() {
  useEffect(() => {
    if (window.location.pathname.includes('/weekly-report-access')) {
      const reloadKey = 'wr_reload_attempt';
      const hasReloaded = sessionStorage.getItem(reloadKey);
      if (!hasReloaded) {
        sessionStorage.setItem(reloadKey, 'true');
        window.location.reload();
      }
    }
  }, []);

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col justify-center items-center p-6 relative overflow-hidden font-sans text-slate-800">
      {/* Soft Ambient Background Blobs */}
      <div className="absolute top-[-10%] left-[-10%] w-[40rem] h-[40rem] rounded-full bg-gradient-to-br from-blue-200/35 to-indigo-100/20 blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[40rem] h-[40rem] rounded-full bg-gradient-to-tr from-indigo-100/40 to-blue-50/30 blur-[120px] pointer-events-none" />
      
      {/* Subtle Grid Overlay */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#e2e8f080_1px,transparent_1px),linear-gradient(to_bottom,#e2e8f080_1px,transparent_1px)] bg-[size:24px_24px] pointer-events-none" />

      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.4 }}
        className="w-full max-w-md bg-white/70 backdrop-blur-xl border border-white rounded-3xl p-8 md:p-10 shadow-2xl shadow-slate-200/80 z-10 text-center space-y-6"
      >
        <div className="w-16 h-16 bg-red-50 border border-red-100 rounded-2xl flex items-center justify-center mx-auto shadow-sm">
          <FileQuestion className="w-8 h-8 text-red-500" />
        </div>

        <div className="space-y-2">
          <h1 className="text-6xl font-black text-[#102A43] tracking-tight">404</h1>
          <h2 className="text-xl font-bold text-slate-800">Page Not Found</h2>
          <p className="text-sm text-slate-500 leading-relaxed">
            The page you are looking for might have been removed, had its name changed, or is temporarily unavailable.
          </p>
        </div>

        <div className="pt-2">
          {(() => {
            const hostname = typeof window !== 'undefined' ? window.location.hostname : '';
            const checkinHost = import.meta.env.VITE_CHECKIN_PORTAL_HOST || 'checkin-portal.web.app';
            const isCheckin = hostname.includes(checkinHost) || hostname.includes('checkin') || hostname.includes('kiosk');
            const targetPath = isCheckin ? '/' : '/login';
            const buttonText = isCheckin ? 'Back to Portal' : 'Back to login';
            return (
              <Link to={targetPath}>
                <Button variant="accent" icon={ArrowLeft} className="w-full justify-center">
                  {buttonText}
                </Button>
              </Link>
            );
          })()}
        </div>
      </motion.div>
    </div>
  );
}
