import { useParams, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useState, useEffect, useRef } from 'react';
import {
  BookOpen,
  Sparkles,
  Calendar,
  User,
  Maximize2,
  X,
  Palette,
  Star,
  MessageSquare,
  Check
} from 'lucide-react';
import { useDataStore } from '../../../store/useDataStore';
import { useAuthStore } from '../../../store/useAuthStore';
import { formatAmericanDate } from '../../../utils/date';
import { getVideoEmbedUrl } from '../../../utils/video';
import logoImg from '../../../assets/full-logo.png';

const getYouTubeEmbedUrl = getVideoEmbedUrl;

function ParticleWave() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let animationFrameId;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const handleResize = () => {
      if (!canvas) return;
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };
    window.addEventListener('resize', handleResize);

    let phase = 0;
    const draw = () => {
      ctx.clearRect(0, 0, width, height);
      
      const numRows = 45;
      const numCols = 85;
      const fov = 400;
      const centerX = width / 2;
      const centerY = height / 2.2;

      // Draw particle wave with 3D perspective projection
      for (let r = 0; r < numRows; r++) {
        const z = 150 + r * 18; // Depth value
        const depthPercent = r / numRows; // 0 to 1

        for (let c = 0; c < numCols; c++) {
          // X goes from negative to positive across center
          const x = (c - numCols / 2) * 32;

          // Multi-frequency wave formula to get natural 3D folds and ripples
          const angleX = x * 0.0028 + phase;
          const angleZ = z * 0.0035 - phase * 0.8;
          
          // Undulation height (increased amplitude by 2x)
          const y = Math.sin(angleX) * 320 * Math.cos(angleZ * 0.4) + 
                    Math.cos(x * 0.0015 + phase) * 120 + 
                    Math.sin(z * 0.008 + phase) * 80;

          // 3D projection calculations (shifted higher one more time)
          const scale = fov / (fov + z);
          const screenX = centerX + x * scale;
          const screenY = centerY + (y - 250) * scale;

          // Only draw if within viewport bounds
          if (screenX >= 0 && screenX <= width && screenY >= 0 && screenY <= height) {
            // Particle size based on depth projection
            const size = Math.max(0.6, 3.8 * scale * (1.1 + Math.sin(angleX) * 0.3));

            // Particle opacity - fade in background and accentuate peaks (slightly increased)
            const baseOpacity = (1 - depthPercent * 0.75) * 0.14;
            const waveAccent = 0.35 + 0.65 * ((y + 180) / 360);
            const opacity = Math.min(0.20, Math.max(0.008, baseOpacity * waveAccent));

            // Use LevelUp Academy brand blue color matching the user's request
            ctx.fillStyle = `rgba(24, 101, 242, ${opacity})`;

            ctx.beginPath();
            ctx.arc(screenX, screenY, size, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
      
      phase += 0.003;
      animationFrameId = requestAnimationFrame(draw);
    };
    
    draw();

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  return (
    <canvas 
      ref={canvasRef} 
      className="fixed top-0 left-0 w-screen h-screen pointer-events-none z-0"
    />
  );
}

export default function SharedActivityReport() {
  const { campId, date } = useParams();
  const { activities, camps, teachers, fetchAllData, isLoading } = useDataStore();
  const { isAuthenticated, login, logout } = useAuthStore();
  const [activeImage, setActiveImage] = useState(null);
  
  // Login states for inline verification
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  // Feedback states
  const [ratings, setRatings] = useState({
    curriculum: 0,
    activities: 0,
    teacher: 0,
    updates: 0,
  });
  const [suggestion, setSuggestion] = useState('');
  const [isSubmitted, setIsSubmitted] = useState(false);

  useEffect(() => {
    fetchAllData();
  }, [fetchAllData]);

  const handleInlineLogin = async (e) => {
    e.preventDefault();
    setLoginError('');
    setIsLoggingIn(true);
    const result = await login(loginEmail, loginPassword);
    setIsLoggingIn(false);
    if (!result.success) {
      setLoginError(result.error);
    } else {
      fetchAllData();
    }
  };

  const handleRatingChange = (category, value) => {
    setRatings(prev => ({ ...prev, [category]: value }));
  };

  const handleFeedbackSubmit = (e) => {
    e.preventDefault();
    setIsSubmitted(true);
  };

  const selectedCamp = camps.find(
    (c) => String(c.id) === String(campId) || c.name.toLowerCase().replace(/\s+/g, '-') === campId.toLowerCase()
  );
  
  const teacher = selectedCamp ? teachers.find((t) => String(t.id) === String(selectedCamp.teacherId)) : null;

  const classActivities = activities.filter(
    (a) => String(a.campId) === String(selectedCamp?.id) && a.date === date
  );

  const allImages = classActivities.flatMap((activity) => 
    (activity.images || []).map((img, idx) => ({
      url: img,
      activityTitle: activity.title,
      id: `${activity.id}-${idx}`
    }))
  );

  const getActivityIcon = (type) => {
    switch (type?.toLowerCase()) {
      case 'drawing':
      case 'painting':
      case 'art':
        return <Palette className="w-5 h-5 text-[#1865F2]" />;
      case 'story_reading':
      case 'reading':
      case 'story':
        return <BookOpen className="w-5 h-5 text-[#1865F2]" />;
      default:
        return <Star className="w-5 h-5 text-[#1865F2]" />;
    }
  };

  if (isLoading && camps.length === 0) {
    return (
      <div className="min-h-screen bg-[#102A43] flex items-center justify-center p-4">
        <div className="text-center space-y-4">
          <div className="w-12 h-12 border-4 border-[#1865F2] border-t-transparent rounded-full animate-spin mx-auto"></div>
          <p className="text-white font-medium text-sm animate-pulse">Loading activity report...</p>
        </div>
      </div>
    );
  }

  if (!selectedCamp) {
    if (!isAuthenticated || camps.length === 0) {
      return (
        <div className="min-h-screen bg-[#102A43] flex items-center justify-center p-4">
          <div className="max-w-md w-full space-y-6 bg-slate-900/80 backdrop-blur-md p-8 rounded-3xl border border-white/10 shadow-2xl">
            <div className="text-center">
              <img src={logoImg} alt="LevelUp Academy Logo" className="h-16 w-auto object-contain mx-auto mb-6" />
              <h3 className="text-2xl font-bold text-white">Access Shared Report</h3>
              <p className="text-slate-300 text-sm mt-2">
                Please enter your portal credentials to unlock and view this daily report.
              </p>
            </div>
            
            <form onSubmit={handleInlineLogin} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">Email Address</label>
                <input
                  type="email"
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder="e.g. parent@school.com"
                  required
                  className="w-full px-4 py-3 bg-white/10 border border-white/10 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-[#1865F2]/50 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">Password</label>
                <input
                  type="password"
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="********"
                  required
                  className="w-full px-4 py-3 bg-white/10 border border-white/10 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-[#1865F2]/50 text-sm"
                />
              </div>

              {loginError && (
                <div className="p-3 bg-red-500/20 border border-red-500/30 rounded-xl text-red-200 text-xs text-center font-medium">
                  {loginError}
                </div>
              )}

              <button
                type="submit"
                disabled={isLoggingIn}
                className="w-full bg-gradient-to-r from-accent to-blue-500 hover:opacity-95 text-white font-black py-3 rounded-xl text-sm transition-all shadow-md hover:shadow-lg disabled:opacity-50"
              >
                {isLoggingIn ? 'Verifying...' : 'Unlock Report'}
              </button>
            </form>

            <div className="text-center pt-2">
              <Link to="/login" className="text-xs text-slate-400 hover:text-white underline transition-colors">
                Go to Main Login Screen
              </Link>
            </div>
          </div>
        </div>
      );
    }

    return (
      <div className="min-h-screen bg-[#102A43] flex items-center justify-center p-4">
        <div className="max-w-md w-full text-center space-y-6 bg-slate-900/60 backdrop-blur-md p-8 rounded-3xl border border-white/10 shadow-2xl">
          <img src={logoImg} alt="LevelUp Academy Logo" className="h-16 w-auto object-contain mx-auto mb-6" />
          <h3 className="text-2xl font-bold text-white">Camp Report Not Found</h3>
          <p className="text-slate-300 text-sm">
            The camp report link you followed seems to be invalid or has expired.
          </p>
          <div className="flex flex-col gap-3">
            <button
              onClick={() => {
                logout();
                useDataStore.setState({ camps: [], activities: [] });
              }}
              className="w-full bg-white/10 hover:bg-white/20 text-white font-bold px-6 py-3 rounded-xl text-sm border border-white/10 transition-all duration-300"
            >
              Sign In with a Different Account
            </button>
            <Link to="/login" className="inline-block w-full">
              <button className="w-full bg-gradient-to-r from-accent to-blue-500 text-white font-bold px-6 py-3 rounded-xl text-sm hover:shadow-lg hover:shadow-blue-500/20 transition-all duration-300">
                Go to Main Login Page
              </button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const formatDateString = (dateStr) => {
    try {
      const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' };
      const safeDateStr = dateStr && !dateStr.includes('T') ? dateStr + 'T00:00:00Z' : dateStr;
      return new Date(safeDateStr).toLocaleDateString('en-US', options);
    } catch {
      return dateStr;
    }
  };



  return (
    <div className="min-h-screen bg-[#F5F7FA] pb-16 font-sans antialiased text-slate-800 relative overflow-hidden">
      {/* Animated particle wave background matching mockup */}
      <ParticleWave />
      
      {/* Decorative background shapes */}
      <div className="absolute top-0 left-1/4 w-[600px] h-[600px] bg-primary/5 rounded-full blur-3xl -z-10 pointer-events-none" />
      <div className="absolute top-1/3 right-10 w-[400px] h-[400px] bg-accent/5 rounded-full blur-3xl -z-10 pointer-events-none" />

      {/* Top micro-bar for branding */}
      <div className="bg-primary text-white/80 py-2.5 px-4 text-center text-xs font-semibold tracking-wider uppercase border-b border-white/10">
        <span className="flex items-center justify-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5 text-accent animate-pulse" />
          Official Parent updates portal
        </span>
      </div>

      <div className="max-w-[1400px] mx-auto px-6 sm:px-10 lg:px-16 mt-1 space-y-6">
        
        {/* 2. Hero Section: Premium Transparent Layout */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="pt-4 pb-6 px-4 sm:px-6 relative z-10 animate-fade-in text-center flex flex-col items-center justify-center"
        >
          {/* Subtitle Pill */}
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-blue-500/10 border border-blue-500/20 text-xs font-black text-[#1865F2] uppercase tracking-widest mx-auto mb-6">
            <Sparkles className="w-3.5 h-3.5 animate-spin" style={{ animationDuration: '3s' }} />
            Parent Updates Portal
          </div>
          
          <div className="space-y-8 max-w-5xl mx-auto">
            <h1 className="leading-tight">
              <span className="font-serif italic font-normal text-6xl sm:text-8xl text-[#102A43] block mb-2">{selectedCamp.name}</span>
              <span className="font-sans font-black tracking-widest text-lg sm:text-xl uppercase bg-gradient-to-r from-[#7C3AED] to-[#1865F2] bg-clip-text text-transparent block">Daily Activity Report</span>
            </h1>
            
            <div className="h-1.5 w-28 bg-gradient-to-r from-indigo-400 to-blue-500 mx-auto rounded-full" />
            
            <p className="text-slate-600 text-lg sm:text-xl leading-relaxed font-semibold max-w-4xl mx-auto">
              {selectedCamp.description}
            </p>

            {/* Info Badges (Transparent, larger text) */}
            <div className="pt-6 flex flex-wrap items-center justify-center gap-12">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-blue-500/10 rounded-2xl border border-blue-500/20">
                  <Calendar className="w-6 h-6 text-[#1865F2]" />
                </div>
                <div className="text-left">
                  <p className="text-xs text-slate-400 font-extrabold uppercase tracking-widest">Report Date</p>
                  <p className="text-lg sm:text-xl font-black text-[#102A43]">{formatDateString(date)}</p>
                </div>
              </div>
              
              {teacher && (
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-blue-500/10 rounded-2xl border border-blue-500/20">
                    <User className="w-6 h-6 text-[#1865F2]" />
                  </div>
                  <div className="text-left">
                    <p className="text-xs text-slate-400 font-extrabold uppercase tracking-widest">Camp Teacher</p>
                    <p className="text-lg sm:text-xl font-black text-[#102A43]">{teacher.name}</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </motion.div>

        {/* 2. Main Content: Activities Feed */}
        <div className="space-y-6">
          {classActivities.length > 0 ? (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center pt-6 relative z-10">
              
              {/* Left Column: Seamless Activity Details (Inspired by Mockup) */}
              <div className={`space-y-8 ${allImages.length > 0 ? 'lg:col-span-7' : 'lg:col-span-12'}`}>
                <div className="space-y-6 text-slate-700">
                  
                  {/* Top Subtitle and Header */}
                  <div className="space-y-3 text-left">
                    <span className="text-xs font-bold text-[#1865F2] uppercase tracking-widest block">
                      OUR ACTIVITIES
                    </span>
                    <h2 className="text-3xl sm:text-4xl font-extrabold text-[#102A43] tracking-tight leading-tight">
                      Daily Learning & <span className="text-[#1865F2]">Activity Highlights</span>
                    </h2>
                    <p className="text-slate-500 text-sm sm:text-base leading-relaxed max-w-xl">
                      Here is an overview of the curriculum and interactive learning experiences conducted today.
                    </p>
                  </div>

                  {/* Grid Layout of Activities resembling the mockup */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-8 pt-4">
                    {classActivities.map((activity) => (
                      <div key={activity.id} className="space-y-3 text-left">
                        <div className="p-2 bg-blue-50 w-fit rounded-xl text-[#1865F2] shadow-2xs">
                          {getActivityIcon(activity.type)}
                        </div>
                        <h3 className="text-lg font-extrabold text-[#102A43] tracking-tight">
                          {activity.title}
                        </h3>
                        <p className="text-slate-500 text-sm leading-relaxed">
                          {activity.description}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Right Column: Sliced Gallery Section (Staggered vertical cards) */}
              {allImages.length > 0 && (
                <div className="lg:col-span-5 relative w-full flex items-center justify-center lg:justify-end py-12">
                  <div className="flex gap-2.5 items-center justify-center w-full max-w-md">
                    {/* Ensure exactly 4 slices by padding the array if necessary */}
                    {[...allImages, ...allImages, ...allImages, ...allImages].slice(0, 4).map((image, idx) => {
                      // Apply staggered vertical offsets to columns
                      const offsets = ['translate-y-4', 'translate-y-0', 'translate-y-8', 'translate-y-2'];
                      const hoverOffsets = ['hover:-translate-y-1', 'hover:-translate-y-4', 'hover:translate-y-3', 'hover:-translate-y-2'];
                      
                      return (
                        <motion.div
                          key={`${image.id}-${idx}`}
                          whileHover={{ scale: 1.05 }}
                          onClick={() => setActiveImage(image.url)}
                          className={`flex-1 min-w-[70px] max-w-[90px] aspect-[1/3.5] rounded-full overflow-hidden bg-slate-100 border border-slate-200 shadow-lg cursor-zoom-in transition-all duration-500 transform ${offsets[idx]} ${hoverOffsets[idx]} grayscale hover:grayscale-0 hover:shadow-xl relative group`}
                        >
                          {image.url.match(/\.(mp4|webm|mov)$/i) ? (
                            <video
                              src={image.url}
                              className="w-full h-full object-cover select-none pointer-events-none"
                            />
                          ) : (
                            <img
                              src={image.url}
                              alt={image.activityTitle}
                              className="w-full h-full object-cover select-none pointer-events-none"
                            />
                          )}
                          <div className="absolute inset-0 bg-primary/20 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                            <Maximize2 className="w-3.5 h-3.5 text-white" />
                          </div>
                        </motion.div>
                      );
                    })}
                  </div>
                </div>
              )}

            </div>
          ) : (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-center py-20 bg-white rounded-3xl border border-slate-200 shadow-sm space-y-6"
            >
              <BookOpen className="w-16 h-16 text-slate-300 mx-auto" />
              <div className="space-y-2">
                <h3 className="text-xl font-bold text-primary">Timeline Empty</h3>
                <p className="text-slate-400 max-w-xs mx-auto text-xs">
                  There are no published activities for this camp on {formatAmericanDate(date)} yet.
                </p>
              </div>
            </motion.div>
          )}
        </div>

        {/* 3. New Section: Dedicated Photo Gallery showing ALL images */}
        {allImages.length > 0 && (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="pt-12 border-t border-slate-200/50 relative z-10"
          >
            <div className="space-y-4 mb-8 text-center sm:text-left">
              <span className="text-xs font-bold text-[#1865F2] uppercase tracking-widest block">
                Activity Gallery
              </span>
              <h2 className="text-3xl font-extrabold text-[#102A43] tracking-tight">
                Captured <span className="text-[#1865F2]">Moments</span>
              </h2>
              <p className="text-slate-500 text-sm sm:text-base max-w-xl">
                Browse through all the high-resolution images from today's classroom highlights. Click on any image to view it full-screen.
              </p>
            </div>

            <motion.div 
              variants={{
                hidden: { opacity: 0 },
                show: {
                  opacity: 1,
                  transition: { staggerChildren: 0.08 }
                }
              }}
              initial="hidden"
              whileInView="show"
              viewport={{ once: true, margin: "-100px" }}
              className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-8"
            >
              {allImages.map((image, idx) => (
                <motion.div
                  key={`${image.id}-gallery-${idx}`}
                  variants={{
                    hidden: { opacity: 0, y: 30, scale: 0.95 },
                    show: { opacity: 1, y: 0, scale: 1, transition: { type: "spring", stiffness: 80, damping: 14 } }
                  }}
                  whileHover={{ 
                    y: -12, 
                    scale: 1.04, 
                    rotate: idx % 2 === 0 ? 1.5 : -1.5,
                    transition: { duration: 0.3, ease: "easeOut" } 
                  }}
                  onClick={() => setActiveImage(image.url)}
                  className="relative aspect-square rounded-[2rem] overflow-hidden bg-slate-50 border border-slate-200/40 shadow-md hover:shadow-2xl cursor-zoom-in transition-shadow duration-300 group"
                >
                  {image.url.match(/\.(mp4|webm|mov)$/i) ? (
                    <video
                      src={image.url}
                      className="w-full h-full object-cover group-hover:scale-108 transition-transform duration-700 ease-out"
                    />
                  ) : (
                    <img
                      src={image.url}
                      alt={image.activityTitle}
                      className="w-full h-full object-cover group-hover:scale-108 transition-transform duration-700 ease-out"
                    />
                  )}
                  <div className="absolute inset-0 bg-slate-950/20 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center">
                    <div className="p-3 bg-white/90 backdrop-blur-sm rounded-full shadow-lg scale-75 group-hover:scale-100 transition-transform duration-300">
                      <Maximize2 className="w-5 h-5 text-[#1865F2]" />
                    </div>
                  </div>
                </motion.div>
              ))}
            </motion.div>
          </motion.div>
        )}

        {/* 3.5 YouTube Video Embed */}
        {classActivities.length > 0 && classActivities[0]?.youtubeUrl && getYouTubeEmbedUrl(classActivities[0].youtubeUrl) && (
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="pt-12 border-t border-slate-200/50 relative z-10"
          >
            <div className="max-w-4xl mx-auto bg-white/70 backdrop-blur-xl border border-slate-200/40 rounded-[2.5rem] p-6 sm:p-10 shadow-[0_20px_50px_rgba(0,0,0,0.02)] space-y-6 text-left">
              <h3 className="text-2xl font-black text-[#102A43] tracking-tight">
                Daily Highlights Video
              </h3>
              <div className="relative aspect-video w-full rounded-3xl overflow-hidden shadow-lg border border-slate-200">
                <iframe
                  src={getYouTubeEmbedUrl(classActivities[0].youtubeUrl)}
                  title="Classroom Highlights Video"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                  className="absolute inset-0 w-full h-full border-0"
                />
              </div>
              {classActivities[0]?.youtubeDescription && (
                <p className="text-sm text-slate-600 font-medium leading-relaxed pt-1">
                  {classActivities[0].youtubeDescription}
                </p>
              )}
            </div>
          </motion.div>
        )}

        {/* 4. Feedback & Suggestions Section */}
        {classActivities.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="pt-12 border-t border-slate-200/50 relative z-10"
          >
            <div className="max-w-4xl mx-auto">
              {isSubmitted ? (
                <motion.div
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="bg-white/90 backdrop-blur-xl border border-blue-100 rounded-[2.5rem] p-10 text-center shadow-[0_20px_50px_rgba(24,101,242,0.05)] space-y-6"
                >
                  <div className="w-16 h-16 bg-blue-50 text-[#1865F2] rounded-full flex items-center justify-center mx-auto border border-blue-100 shadow-inner">
                    <Check className="w-8 h-8" />
                  </div>
                  <div className="space-y-2">
                    <h3 className="text-3xl font-black text-[#102A43]">Thank You!</h3>
                    <p className="text-slate-500 max-w-md mx-auto text-base">
                      Your feedback and suggestions have been shared directly with our administration and camp instructors. We appreciate your partnership!
                    </p>
                  </div>
                  <button
                    onClick={() => {
                      setRatings({ curriculum: 0, activities: 0, teacher: 0, updates: 0 });
                      setSuggestion('');
                      setIsSubmitted(false);
                    }}
                    className="px-6 py-2.5 bg-blue-50 hover:bg-blue-100/80 text-[#1865F2] font-extrabold rounded-xl text-xs transition-colors border border-blue-100"
                  >
                    Submit Another Response
                  </button>
                </motion.div>
              ) : (
                <div className="bg-white/75 backdrop-blur-2xl border border-white/50 rounded-[3rem] p-8 sm:p-12 shadow-[0_30px_70px_rgba(24,101,242,0.03)] space-y-10 relative overflow-hidden">
                  {/* Decorative glows inside card */}
                  <div className="absolute -top-24 -left-24 w-72 h-72 bg-blue-500/5 rounded-full blur-3xl pointer-events-none" />
                  <div className="absolute -bottom-24 -right-24 w-72 h-72 bg-indigo-500/5 rounded-full blur-3xl pointer-events-none" />

                  <div className="space-y-4 text-center relative z-10">
                    <span className="text-xs font-black text-[#1865F2] uppercase tracking-widest bg-blue-500/10 px-4 py-1.5 rounded-full">
                      Share Your Experience
                    </span>
                    <h2 className="text-4xl font-extrabold text-[#102A43] tracking-tight pt-2">
                      Daily Report <span className="bg-gradient-to-r from-[#7C3AED] to-[#1865F2] bg-clip-text text-transparent">Feedback</span>
                    </h2>
                    <p className="text-slate-500 text-sm sm:text-base max-w-xl mx-auto font-medium">
                      Your quick ratings help us continuously enhance the classroom experience. Let us know how we did today!
                    </p>
                  </div>

                  <form onSubmit={handleFeedbackSubmit} className="space-y-8 relative z-10">
                    {/* Grid containing the 4 Feedback topics */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                      {[
                        { key: 'curriculum', label: 'Learning & Curriculum', icon: <BookOpen className="w-5 h-5 text-[#1865F2]" />, bg: 'bg-blue-50/50' },
                        { key: 'activities', label: 'Classroom Activities', icon: <Palette className="w-5 h-5 text-indigo-500" />, bg: 'bg-indigo-50/30' },
                        { key: 'teacher', label: 'Teacher Engagement', icon: <User className="w-5 h-5 text-emerald-500" />, bg: 'bg-emerald-50/30' },
                        { key: 'updates', label: 'Communication & Updates', icon: <MessageSquare className="w-5 h-5 text-blue-500" />, bg: 'bg-blue-50/30' }
                      ].map((topic) => (
                        <motion.div 
                          key={topic.key}
                          whileHover={{ y: -4 }}
                          className={`${topic.bg} border border-slate-100/80 p-6 rounded-[1.8rem] flex flex-col justify-between gap-4 shadow-sm hover:shadow-md transition-all duration-300`}
                        >
                          <div className="flex items-center gap-3">
                            <div className="p-2.5 bg-white rounded-xl shadow-2xs">
                              {topic.icon}
                            </div>
                            <span className="text-sm font-black text-[#102A43]">
                              {topic.label}
                            </span>
                          </div>
                          
                          {/* Interactive Star Picker */}
                          <div className="flex items-center gap-2 pt-2">
                            {[1, 2, 3, 4, 5].map((starValue) => {
                              const isSelected = ratings[topic.key] >= starValue;
                              return (
                                <button
                                  key={starValue}
                                  type="button"
                                  onClick={() => handleRatingChange(topic.key, starValue)}
                                  className="focus:outline-none transition-transform hover:scale-120 active:scale-90"
                                >
                                  <Star 
                                    className={`w-7 h-7 transition-all duration-300 ${
                                      isSelected 
                                        ? 'text-amber-400 fill-amber-400 drop-shadow-[0_2px_8px_rgba(251,191,36,0.3)]' 
                                        : 'text-slate-300 hover:text-amber-300'
                                    }`} 
                                  />
                                </button>
                              );
                            })}
                          </div>
                        </motion.div>
                      ))}
                    </div>

                    {/* Suggestion / Text feedback */}
                    <div className="space-y-3 text-left">
                      <label 
                        htmlFor="suggestion" 
                        className="text-xs font-black text-[#102A43] uppercase tracking-widest flex items-center gap-2"
                      >
                        <MessageSquare className="w-4 h-4 text-[#1865F2]" /> Additional Comments or Suggestions
                      </label>
                      <textarea
                        id="suggestion"
                        rows={4}
                        value={suggestion}
                        onChange={(e) => setSuggestion(e.target.value)}
                        placeholder="Write your feedback, requests, or questions here..."
                        className="w-full bg-white/95 border border-slate-200/80 rounded-[1.5rem] p-5 text-sm font-medium focus:ring-4 focus:ring-blue-500/10 focus:border-[#1865F2] outline-none transition-all placeholder:text-slate-400 resize-none shadow-sm"
                      />
                    </div>

                    {/* Submit Button */}
                    <div className="flex justify-center pt-2">
                      <button
                        type="submit"
                        className="w-full sm:w-auto bg-gradient-to-r from-[#7C3AED] to-[#1865F2] hover:opacity-95 active:scale-98 text-white font-black px-12 py-4 rounded-[1.2rem] text-sm transition-all shadow-lg hover:shadow-xl hover:shadow-blue-500/20"
                      >
                        Submit Feedback
                      </button>
                    </div>
                  </form>
                </div>
              )}
            </div>
          </motion.div>
        )}

      </div>

      {/* Image Lightbox Modal */}
      {activeImage && (
        <div 
          className="fixed inset-0 bg-primary/90 z-50 flex items-center justify-center p-4 backdrop-blur-sm"
          onClick={() => setActiveImage(null)}
        >
          <div className="relative max-w-4xl max-h-[85vh] w-full flex items-center justify-center">
            <button 
              className="absolute -top-12 right-0 p-2 bg-white/10 hover:bg-white/20 rounded-full text-white transition-colors"
              onClick={() => setActiveImage(null)}
            >
              <X className="w-6 h-6" />
            </button>
            {activeImage?.match(/\.(mp4|webm|mov)$/i) ? (
              <video 
                src={activeImage} 
                controls
                autoPlay
                className="max-w-full max-h-[85vh] object-contain rounded-2xl shadow-2xl border border-white/10" 
              />
            ) : (
              <img 
                src={activeImage} 
                alt="Preview" 
                className="max-w-full max-h-[85vh] object-contain rounded-2xl shadow-2xl border border-white/10" 
              />
            )}
          </div>
        </div>
      )}
    </div>
  );
}

