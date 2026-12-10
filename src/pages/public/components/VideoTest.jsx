import { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Video, 
  Upload, 
  Link as LinkIcon, 
  Play, 
  Eye, 
  Trash2, 
  FileVideo, 
  ExternalLink,
  Info,
  Calendar,
  Sparkles
} from 'lucide-react';

// Helper to convert Google Drive sharing links to embeddable preview links
const parseVideoUrl = (url) => {
  if (!url) return null;

  // Google Drive
  const driveIdRegex = /\/file\/d\/([a-zA-Z0-9_-]+)\/(?:view|preview)/;
  const driveOpenRegex = /[?&]id=([a-zA-Z0-9_-]+)/;
  
  if (url.includes('drive.google.com')) {
    const idMatch = url.match(driveIdRegex) || url.match(driveOpenRegex);
    if (idMatch && idMatch[1]) {
      return {
        type: 'google-drive',
        embedUrl: `https://drive.google.com/file/d/${idMatch[1]}/preview`,
        rawUrl: url
      };
    }
  }

  // YouTube
  const youtubeRegex = /(?:youtube\.com\/(?:[^/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/)([^"&?/ ]{11})/;
  const ytMatch = url.match(youtubeRegex);
  if (ytMatch && ytMatch[1]) {
    return {
      type: 'youtube',
      embedUrl: `https://www.youtube.com/embed/${ytMatch[1]}`,
      rawUrl: url
    };
  }

  // Direct Video Link (MP4, WebM, Ogg, etc.)
  return {
    type: 'direct',
    embedUrl: url,
    rawUrl: url
  };
};

export default function VideoTest() {
  const [videoLink, setVideoLink] = useState('');
  const [videoObjectUrl, setVideoObjectUrl] = useState('');
  const [videoSource, setVideoSource] = useState(null); // { type, url }
  const [isPreviewMode, setIsPreviewMode] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);

  const fileInputRef = useRef(null);
  const videoRef = useRef(null);

  const handleLinkSubmit = (e) => {
    e.preventDefault();
    if (!videoLink.trim()) return;

    const parsed = parseVideoUrl(videoLink.trim());
    if (parsed) {
      // Clean up previous file URL if any
      if (videoObjectUrl) {
        URL.revokeObjectURL(videoObjectUrl);
        setVideoObjectUrl('');
      }
      setVideoSource({
        type: parsed.type,
        url: parsed.embedUrl,
        originalUrl: parsed.rawUrl
      });
      setIsPlaying(false);
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Clean up previous file URL if any
    if (videoObjectUrl) {
      URL.revokeObjectURL(videoObjectUrl);
    }

    const objectUrl = URL.createObjectURL(file);
    setVideoObjectUrl(objectUrl);
    setVideoLink('');
    setVideoSource({
      type: 'direct',
      url: objectUrl,
      fileName: file.name
    });
    setIsPlaying(false);
  };

  const handleDragOver = (e) => {
    e.preventDefault();
  };

  const handleDrop = (e) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (file && file.type.startsWith('video/')) {
      // Clean up previous file URL if any
      if (videoObjectUrl) {
        URL.revokeObjectURL(videoObjectUrl);
      }

      const objectUrl = URL.createObjectURL(file);
      setVideoObjectUrl(objectUrl);
      setVideoLink('');
      setVideoSource({
        type: 'direct',
        url: objectUrl,
        fileName: file.name
      });
      setIsPlaying(false);
    }
  };

  const clearVideo = () => {
    if (videoObjectUrl) {
      URL.revokeObjectURL(videoObjectUrl);
    }
    setVideoObjectUrl('');
    setVideoLink('');
    setVideoSource(null);
    setIsPlaying(false);
  };

  const togglePlay = () => {
    if (videoRef.current) {
      if (isPlaying) {
        videoRef.current.pause();
      } else {
        videoRef.current.play().catch(err => console.log('Playback error:', err));
      }
      setIsPlaying(!isPlaying);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      {/* Header */}
      <div className="mb-8 text-center">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 text-blue-600 text-xs font-semibold mb-3 border border-blue-100">
          <Sparkles className="w-3.5 h-3.5" />
          Interactive Video Component sandbox
        </div>
        <h1 className="text-3xl font-extrabold text-slate-800 tracking-tight">
          Video Report Preview sandbox
        </h1>
        <p className="text-slate-500 mt-2 max-w-xl mx-auto">
          Test uploading a local video file or pasting shared links (Google Drive, YouTube, direct MP4) to see how they render and play inside report cards.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        {/* Left Control Column */}
        <div className="lg:col-span-5 space-y-6">
          
          {/* Uploader Card */}
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6">
            <h2 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
              <Video className="w-5 h-5 text-blue-600" />
              Source Setup
            </h2>

            {/* Link Input Section */}
            <form onSubmit={handleLinkSubmit} className="mb-6">
              <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
                Paste Video Link
              </label>
              <div className="relative">
                <input
                  type="text"
                  placeholder="Paste Google Drive, YouTube, or direct MP4 link..."
                  value={videoLink}
                  onChange={(e) => setVideoLink(e.target.value)}
                  className="w-full pl-10 pr-20 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white text-sm transition-all"
                />
                <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400">
                  <LinkIcon className="w-4 h-4" />
                </div>
                <button
                  type="submit"
                  className="absolute right-2 top-1/2 -translate-y-1/2 px-3 py-1 bg-blue-600 hover:bg-blue-700 text-white font-medium text-xs rounded-lg transition-colors cursor-pointer"
                >
                  Load
                </button>
              </div>
              <p className="text-[11px] text-slate-400 mt-1.5 flex items-center gap-1">
                <Info className="w-3 h-3 flex-shrink-0" />
                Supports standard Google Drive shared links automatically.
              </p>
            </form>

            <div className="relative my-6 flex items-center justify-center">
              <div className="absolute inset-0 flex items-center">
                <span className="w-full border-t border-slate-100" />
              </div>
              <span className="relative bg-white px-3 text-xs font-semibold text-slate-400 uppercase">
                Or Upload File
              </span>
            </div>

            {/* Drag & Drop Upload Section */}
            <div
              onDragOver={handleDragOver}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className="border-2 border-dashed border-slate-200 hover:border-blue-500 bg-slate-50/50 hover:bg-blue-50/20 rounded-2xl p-6 text-center cursor-pointer transition-all duration-200 group"
            >
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileChange}
                accept="video/*"
                className="hidden"
              />
              <div className="w-12 h-12 bg-white rounded-full flex items-center justify-center shadow-sm border border-slate-100 mx-auto mb-3 group-hover:scale-105 transition-transform duration-200">
                <Upload className="w-5 h-5 text-slate-400 group-hover:text-blue-500 transition-colors" />
              </div>
              <span className="block text-sm font-semibold text-slate-700">
                Click to upload video
              </span>
              <span className="block text-xs text-slate-400 mt-1">
                Drag and drop MP4, WebM, or MOV files here
              </span>
            </div>

            {/* Active Video Status */}
            {videoSource && (
              <div className="mt-6 p-4 rounded-xl bg-slate-50 border border-slate-200/60 flex items-center justify-between gap-3 animate-fade-in">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 bg-blue-100/70 text-blue-600 rounded-lg flex items-center justify-center flex-shrink-0">
                    <FileVideo className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-700 truncate">
                      {videoSource.fileName || 'Linked Video source'}
                    </p>
                    <p className="text-[10px] text-slate-400 capitalize">
                      Type: {videoSource.type.replace('-', ' ')}
                    </p>
                  </div>
                </div>
                <button
                  onClick={clearVideo}
                  className="p-1.5 hover:bg-red-50 text-slate-400 hover:text-red-500 rounded-lg transition-colors cursor-pointer"
                  title="Remove video"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>

          {/* Integration Guide */}
          <div className="bg-gradient-to-br from-slate-800 to-slate-900 rounded-2xl text-white p-6 shadow-md border border-slate-700/30">
            <h3 className="text-base font-bold flex items-center gap-2 mb-3">
              <Info className="w-5 h-5 text-blue-400" />
              How it works
            </h3>
            <ul className="space-y-3 text-xs text-slate-300">
              <li className="flex gap-2">
                <span className="w-5 h-5 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center font-bold text-[10px] text-blue-400 flex-shrink-0">
                  1
                </span>
                <span><strong>File Preview:</strong> Selected local files use temporary local URLs to play instantly without taking backend bandwidth.</span>
              </li>
              <li className="flex gap-2">
                <span className="w-5 h-5 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center font-bold text-[10px] text-blue-400 flex-shrink-0">
                  2
                </span>
                <span><strong>Drive Embeds:</strong> Google Drive links are transformed on-the-fly to preview URLs so they play cleanly within iframe embeds.</span>
              </li>
              <li className="flex gap-2">
                <span className="w-5 h-5 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center font-bold text-[10px] text-blue-400 flex-shrink-0">
                  3
                </span>
                <span><strong>Fluid Layout:</strong> The video component acts responsively, resizing naturally depending on parent report containers.</span>
              </li>
            </ul>
          </div>
        </div>

        {/* Right Preview Column */}
        <div className="lg:col-span-7 space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-800">
              Report Section Mockup
            </h2>
            <div className="flex bg-slate-100 p-0.5 rounded-xl border border-slate-200">
              <button
                onClick={() => setIsPreviewMode(false)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  !isPreviewMode 
                    ? 'bg-white text-slate-800 shadow-sm' 
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                Mock Daily Report Card
              </button>
              <button
                onClick={() => setIsPreviewMode(true)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  isPreviewMode 
                    ? 'bg-white text-slate-800 shadow-sm' 
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                Mock Weekly Grid
              </button>
            </div>
          </div>

          <AnimatePresence mode="wait">
            {!isPreviewMode ? (
              // DAILY REPORT CARD VIEW
              <motion.div
                key="daily"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden"
              >
                {/* Header info */}
                <div className="p-6 border-b border-slate-100 flex justify-between items-start">
                  <div>
                    <span className="px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-600 text-[10px] font-bold uppercase tracking-wider">
                      Daily Activity Report
                    </span>
                    <h3 className="text-xl font-bold text-slate-800 mt-2">
                      Coding & Robotics Session
                    </h3>
                    <p className="text-xs text-slate-400 mt-0.5 flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5" />
                      July 5, 2026 • Campus Main
                    </p>
                  </div>
                </div>

                {/* Report Content */}
                <div className="p-6 space-y-4">
                  <p className="text-sm text-slate-600 leading-relaxed">
                    Today the students successfully built their first custom robot car and programmed basic obstacle avoidance logic using infrared sensors. Here is a video highlight from the testing run:
                  </p>

                  {/* Video Player Box */}
                  <div className="relative rounded-xl overflow-hidden bg-slate-900 aspect-video group shadow-inner border border-slate-200/10">
                    {!videoSource ? (
                      <div className="absolute inset-0 flex flex-col items-center justify-center text-slate-400 p-6 text-center">
                        <div className="w-12 h-12 rounded-full bg-slate-800 flex items-center justify-center mb-3">
                          <Video className="w-6 h-6 text-slate-500" />
                        </div>
                        <p className="text-sm font-semibold text-slate-300">No Video Loaded</p>
                        <p className="text-xs text-slate-500 mt-1 max-w-xs">
                          Configure a source on the left to test the inline media player.
                        </p>
                      </div>
                    ) : (
                      <>
                        {videoSource.type === 'google-drive' || videoSource.type === 'youtube' ? (
                          <iframe
                            src={videoSource.url}
                            className="w-full h-full border-0"
                            allow="autoplay; encrypted-media; picture-in-picture"
                            allowFullScreen
                            title="Embedded Video Player"
                          />
                        ) : (
                          <div className="relative w-full h-full">
                            <video
                              ref={videoRef}
                              src={videoSource.url}
                              className="w-full h-full object-contain"
                              onClick={togglePlay}
                              controls
                              onPlay={() => setIsPlaying(true)}
                              onPause={() => setIsPlaying(false)}
                            />
                            {!isPlaying && (
                              <button
                                onClick={togglePlay}
                                className="absolute inset-0 flex items-center justify-center bg-black/45 hover:bg-black/30 transition-colors group cursor-pointer"
                              >
                                <div className="w-16 h-16 rounded-full bg-blue-600 hover:bg-blue-500 text-white flex items-center justify-center shadow-lg transition-transform group-hover:scale-105 duration-200">
                                  <Play className="w-7 h-7 fill-white translate-x-0.5" />
                                </div>
                              </button>
                            )}
                          </div>
                        )}
                      </>
                    )}
                  </div>

                  {videoSource && (
                    <div className="flex justify-between items-center bg-slate-50/80 px-4 py-3 rounded-xl border border-slate-100">
                      <span className="text-xs font-semibold text-slate-500 flex items-center gap-1.5">
                        <Eye className="w-3.5 h-3.5 text-blue-500" />
                        Plays inside report view
                      </span>
                      {videoSource.originalUrl && (
                        <a
                          href={videoSource.originalUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs font-bold text-blue-600 hover:text-blue-700 flex items-center gap-1 hover:underline cursor-pointer"
                        >
                          Open in Google Drive
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                  )}
                </div>
              </motion.div>
            ) : (
              // WEEKLY REPORT VIEW WITH GRID LAYOUT
              <motion.div
                key="weekly"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="grid grid-cols-1 md:grid-cols-2 gap-6"
              >
                {/* Mock Card 1: Text Update */}
                <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-5 space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-[10px] font-bold text-purple-600 uppercase tracking-wider">
                      Monday Highlight
                    </span>
                    <span className="text-xs text-slate-400">July 6</span>
                  </div>
                  <h4 className="font-bold text-slate-800">Introduction to JavaScript</h4>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    Students learned variables, functions, and loops. They successfully coded their first text-based mini game in the sandbox.
                  </p>
                </div>

                {/* Mock Card 2: Video Highlight */}
                <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-5 space-y-3 flex flex-col justify-between">
                  <div className="space-y-3">
                    <div className="flex justify-between items-center">
                      <span className="text-[10px] font-bold text-blue-600 uppercase tracking-wider">
                        Wednesday Video
                      </span>
                      <span className="text-xs text-slate-400">July 8</span>
                    </div>
                    <h4 className="font-bold text-slate-800">Robot Challenge Day</h4>
                    <p className="text-xs text-slate-500 leading-relaxed">
                      Captured our students racing their custom configured robots against each other in the obstacles track.
                    </p>
                  </div>

                  <div className="relative rounded-xl overflow-hidden bg-slate-900 aspect-video mt-2 border border-slate-100">
                    {!videoSource ? (
                      <div className="absolute inset-0 flex flex-col items-center justify-center text-slate-500 bg-slate-50 text-center p-4">
                        <Video className="w-5 h-5 text-slate-400 mb-1" />
                        <span className="text-[11px] font-semibold text-slate-400">No Video Loaded</span>
                      </div>
                    ) : (
                      <>
                        {videoSource.type === 'google-drive' || videoSource.type === 'youtube' ? (
                          <iframe
                            src={videoSource.url}
                            className="w-full h-full border-0"
                            allow="autoplay; encrypted-media"
                            allowFullScreen
                            title="Embedded Video Player"
                          />
                        ) : (
                          <div className="relative w-full h-full">
                            <video
                              src={videoSource.url}
                              className="w-full h-full object-contain"
                              controls
                            />
                          </div>
                        )}
                      </>
                    )}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
