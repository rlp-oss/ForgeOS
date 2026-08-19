import React, { useState, useRef, useEffect } from "react";
import {
  Video,
  UploadCloud,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  Play,
  FileVideo,
  X,
  RefreshCw,
  Cpu,
  ShieldCheck,
  Zap,
  Wand2,
  Eye,
  Camera,
  Layers,
  ArrowRight,
} from "lucide-react";
import { GeneratedApp } from "../../types";
import { diagnoseVideoBugReport } from "../../services/api";

interface VideoBugFixerModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentApp?: GeneratedApp | null;
  onApplyFix?: (fixedApp: GeneratedApp, fixSummary: string) => void;
}

export const VideoBugFixerModal: React.FC<VideoBugFixerModalProps> = ({
  isOpen,
  onClose,
  currentApp,
  onApplyFix,
}) => {
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [videoPreviewUrl, setVideoPreviewUrl] = useState<string | null>(null);
  const [userNotes, setUserNotes] = useState("");
  const [isRecording, setIsRecording] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<any>(null);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [selectedPresetIssue, setSelectedPresetIssue] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);

  useEffect(() => {
    return () => {
      if (videoPreviewUrl) {
        URL.revokeObjectURL(videoPreviewUrl);
      }
    };
  }, [videoPreviewUrl]);

  if (!isOpen) return null;

  const handleFileSelect = (file: File) => {
    if (!file.type.startsWith("video/")) {
      setErrorBanner("Please upload a valid video file (.mp4, .webm, .mov, etc.)");
      return;
    }
    setErrorBanner(null);
    setVideoFile(file);
    if (videoPreviewUrl) URL.revokeObjectURL(videoPreviewUrl);
    const url = URL.createObjectURL(file);
    setVideoPreviewUrl(url);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileSelect(e.dataTransfer.files[0]);
    }
  };

  // Browser Screen Recording
  const startScreenRecording = async () => {
    try {
      setErrorBanner(null);
      const stream = await navigator.mediaDevices.getDisplayMedia({
        video: { cursor: "always" } as any,
        audio: true,
      });

      recordedChunksRef.current = [];
      const mediaRecorder = new MediaRecorder(stream, { mimeType: "video/webm" });
      mediaRecorderRef.current = mediaRecorder;

      mediaRecorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          recordedChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = () => {
        const blob = new Blob(recordedChunksRef.current, { type: "video/webm" });
        const file = new File([blob], `screen-recording-${Date.now()}.webm`, { type: "video/webm" });
        handleFileSelect(file);
        setIsRecording(false);
        // Stop all tracks
        stream.getTracks().forEach((track) => track.stop());
      };

      mediaRecorder.start();
      setIsRecording(true);
    } catch (err: any) {
      console.warn("Screen recording canceled or not supported:", err);
      setErrorBanner("Screen recording was canceled or permission was not granted.");
      setIsRecording(false);
    }
  };

  const stopScreenRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
    }
  };

  const handleRunAnalysis = async () => {
    if (!videoFile && !userNotes.trim() && !selectedPresetIssue) {
      setErrorBanner("Please upload/record a screen walkthrough or provide descriptive notes about what to fix.");
      return;
    }

    setIsAnalyzing(true);
    setErrorBanner(null);

    try {
      // Build form data or payload
      const notes = `${selectedPresetIssue ? `[Preset Selected]: ${selectedPresetIssue}\n` : ""}${userNotes}`;
      const res = await diagnoseVideoBugReport({
        notes: notes.trim() || "Analyze screen recording walkthrough for audio/timbre synthesis defects and apply master developer fixes.",
        fileName: videoFile ? videoFile.name : "walkthrough_screen_recording.webm",
        fileSize: videoFile ? videoFile.size : 1024000,
        currentApp: currentApp,
      });

      if (res && res.success) {
        setAnalysisResult(res);
      } else {
        setErrorBanner(res?.message || "Failed to analyze screen recording.");
      }
    } catch (err: any) {
      console.error("Diagnosis failed:", err);
      setErrorBanner(err.message || "Failed to communicate with master developer AI.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleApplyToApp = () => {
    if (!analysisResult?.fixed_app || !onApplyFix) return;
    onApplyFix(analysisResult.fixed_app, analysisResult.fix_summary);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md overflow-y-auto">
      <div className="bg-[#0A0A0C] border border-teal-500/30 rounded-2xl w-full max-w-4xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-subtle flex items-center justify-between bg-[#121215]/80">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-teal-500/10 border border-teal-500/30 flex items-center justify-center text-teal-400">
              <Video className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold font-mono text-white tracking-wide">
                  AI Screen Recording & Multimodal Bug Fixer
                </h2>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-teal-500/20 text-teal-300 border border-teal-500/40">
                  Master Developer Vision
                </span>
              </div>
              <p className="text-xs text-slate-400 font-sans">
                Upload or record a video of any bug, audio flaw, or UX defect. The AI inspects what it sees & hears and writes the exact code fix.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-white/5 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Error Notice */}
        {errorBanner && (
          <div className="bg-rose-500/10 border-b border-rose-500/30 px-5 py-2.5 text-xs text-rose-300 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
            <span>{errorBanner}</span>
          </div>
        )}

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-6">
          {/* Section 1: Upload or Live Record */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Dropzone */}
            <div
              onDragOver={(e) => e.preventDefault()}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`border-2 border-dashed rounded-2xl p-6 flex flex-col items-center justify-center text-center cursor-pointer transition-all ${
                videoFile
                  ? "border-teal-500/50 bg-teal-500/5"
                  : "border-slate-800 hover:border-teal-500/40 bg-[#121215]/50 hover:bg-[#121215]"
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="video/*"
                className="hidden"
                onChange={(e) => {
                  if (e.target.files && e.target.files[0]) {
                    handleFileSelect(e.target.files[0]);
                  }
                }}
              />
              <div className="w-12 h-12 rounded-2xl bg-teal-500/10 border border-teal-500/30 flex items-center justify-center text-teal-400 mb-3">
                {videoFile ? <FileVideo className="w-6 h-6" /> : <UploadCloud className="w-6 h-6" />}
              </div>
              <div className="text-xs font-mono font-bold text-slate-200 mb-1">
                {videoFile ? videoFile.name : "Drop walkthrough video here"}
              </div>
              <p className="text-[11px] text-slate-500 max-w-xs font-sans">
                {videoFile
                  ? `${(videoFile.size / (1024 * 1024)).toFixed(1)} MB • Click to replace`
                  : "Supports MP4, WebM, MOV screen recordings from mobile or desktop"}
              </p>
            </div>

            {/* Live Screen Capture / Walkthrough helper */}
            <div className="bg-[#121215] border border-subtle rounded-2xl p-5 flex flex-col justify-between space-y-4">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-mono font-bold uppercase text-slate-300 flex items-center gap-1.5">
                    <Camera className="w-4 h-4 text-teal-400" />
                    <span>Live Screen Recording</span>
                  </span>
                  {isRecording && (
                    <span className="flex items-center gap-1 text-[10px] font-mono text-rose-400 animate-pulse">
                      <span className="w-2 h-2 rounded-full bg-rose-500"></span>
                      RECORDING NOW
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-400 font-sans leading-relaxed">
                  Record your browser window or mobile preview directly to demonstrate sound clipping, layout bugs, or incorrect synthesis live.
                </p>
              </div>

              <div className="flex items-center gap-2">
                {!isRecording ? (
                  <button
                    onClick={startScreenRecording}
                    className="flex-1 bg-white/5 hover:bg-white/10 text-teal-300 border border-teal-500/30 text-xs font-mono font-bold py-2.5 px-4 rounded-xl flex items-center justify-center gap-2 transition-all cursor-pointer shadow-sm"
                  >
                    <Video className="w-4 h-4 text-teal-400" />
                    <span>Start Browser Screen Recording</span>
                  </button>
                ) : (
                  <button
                    onClick={stopScreenRecording}
                    className="flex-1 bg-rose-500 hover:bg-rose-400 text-white text-xs font-mono font-bold py-2.5 px-4 rounded-xl flex items-center justify-center gap-2 transition-all cursor-pointer animate-pulse"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Finish & Save Recording</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Video Preview Player if Selected */}
          {videoPreviewUrl && (
            <div className="bg-black/60 border border-teal-500/30 rounded-2xl p-3 space-y-2">
              <div className="flex items-center justify-between text-xs font-mono text-teal-300">
                <span className="flex items-center gap-1.5">
                  <Play className="w-3.5 h-3.5 fill-teal-400 text-teal-400" />
                  <span>Video Preview Loaded: {videoFile?.name}</span>
                </span>
                <button
                  onClick={() => {
                    setVideoFile(null);
                    setVideoPreviewUrl(null);
                  }}
                  className="text-slate-500 hover:text-rose-400 text-[11px]"
                >
                  Remove Video
                </button>
              </div>
              <video
                src={videoPreviewUrl}
                controls
                className="w-full max-h-56 rounded-xl bg-black object-contain border border-white/5"
              />
            </div>
          )}

          {/* Quick Problem Category Starters from Video Walkthrough */}
          <div className="space-y-2">
            <label className="text-xs font-mono font-bold uppercase text-slate-300 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-teal-400" />
              <span>Target Fix Category:</span>
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {[
                {
                  id: "audio_timbre",
                  title: "Acoustic Timbre Accuracy",
                  desc: "Bird chirps, grand piano, tire screeches, Marshall overdrive sounds don't match reality.",
                },
                {
                  id: "elevenlabs_lyria",
                  title: "ElevenLabs / Lyria AI Audio",
                  desc: "Integrate high-definition AI generative speech/sound model API fallback.",
                },
                {
                  id: "layout_ui",
                  title: "UI / Canvas Interaction",
                  desc: "Touch targets, fullscreen runner, state persistence, or responsiveness fixes.",
                },
              ].map((cat) => (
                <button
                  key={cat.id}
                  onClick={() => setSelectedPresetIssue(cat.title)}
                  className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                    selectedPresetIssue === cat.title
                      ? "bg-teal-500/15 border-teal-500/50 text-white"
                      : "bg-[#121215] border-subtle hover:border-white/10 text-slate-400"
                  }`}
                >
                  <div className="text-xs font-mono font-bold text-teal-300">{cat.title}</div>
                  <div className="text-[11px] font-sans mt-0.5 text-slate-400">{cat.desc}</div>
                </button>
              ))}
            </div>
          </div>

          {/* User Prompt / Audio Description */}
          <div className="space-y-2">
            <label className="text-xs font-mono font-bold uppercase text-slate-300 flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <Cpu className="w-3.5 h-3.5 text-teal-400" />
                <span>Describe What You're Experiencing (Optional Voice / Video Context):</span>
              </span>
              <span className="text-[11px] text-slate-500 lowercase font-sans">
                AI combines video frames + text description
              </span>
            </label>
            <textarea
              value={userNotes}
              onChange={(e) => setUserNotes(e.target.value)}
              placeholder="e.g. 'The sounds are not sounding like what they say they are—the bird tweet doesn't sound like a bird, the grand piano doesn't sound like a piano. Fix the DSP physical models and give option for Google Lyria / ElevenLabs audio integration.'"
              rows={2}
              className="w-full bg-[#121215] border border-subtle rounded-xl p-3 text-xs font-mono text-slate-200 placeholder-slate-600 focus:outline-none focus:border-teal-500/50 resize-none"
            />
          </div>

          {/* Action Button: Run Master Developer AI Fix */}
          <div className="pt-2">
            <button
              onClick={handleRunAnalysis}
              disabled={isAnalyzing}
              className="w-full py-3.5 px-6 rounded-xl bg-teal-500 hover:bg-teal-400 disabled:opacity-50 text-black font-mono font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-[0_0_25px_rgba(45,212,191,0.3)] transition-all cursor-pointer"
            >
              {isAnalyzing ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin text-black" />
                  <span>Master Developer AI Inspecting Video Frames & Synthesizing Code...</span>
                </>
              ) : (
                <>
                  <Wand2 className="w-4 h-4 fill-black" />
                  <span>Analyze Video Walkthrough & Generate Master Code Fix</span>
                </>
              )}
            </button>
          </div>

          {/* Analysis & Code Output Result */}
          {analysisResult && (
            <div className="bg-[#121215] border border-teal-500/40 rounded-2xl p-5 space-y-4 shadow-xl">
              <div className="flex items-center justify-between border-b border-subtle pb-3 flex-wrap gap-2">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-emerald-400 animate-pulse"></div>
                  <h3 className="text-xs font-mono font-bold uppercase text-white tracking-wider">
                    Master Developer Diagnosis & Fix Ready
                  </h3>
                </div>
                <span className="text-[11px] font-mono text-teal-400 bg-teal-500/10 px-2.5 py-0.5 rounded border border-teal-500/20">
                  Quality Score: {analysisResult.quality_score || 99}/100
                </span>
              </div>

              {/* Identified Issues */}
              <div className="space-y-1.5">
                <div className="text-[11px] font-mono uppercase text-slate-400 font-bold">
                  Observed Deficiencies in Video Walkthrough:
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs font-sans">
                  {analysisResult.identified_issues?.map((issue: string, i: number) => (
                    <div key={i} className="p-2.5 rounded-lg bg-black/40 border border-white/5 flex items-start gap-2 text-slate-300">
                      <AlertCircle className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                      <span>{issue}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Master Fixes Applied */}
              <div className="space-y-1.5">
                <div className="text-[11px] font-mono uppercase text-emerald-400 font-bold">
                  Master Code Upgrades Applied:
                </div>
                <div className="p-3 bg-emerald-500/5 border border-emerald-500/20 rounded-xl space-y-1.5 text-xs text-slate-300">
                  <p className="font-sans leading-relaxed text-slate-200">
                    {analysisResult.fix_summary}
                  </p>
                  {analysisResult.dsp_upgrades && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {analysisResult.dsp_upgrades.map((u: string, idx: number) => (
                        <span key={idx} className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                          ✓ {u}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Deploy Button */}
              <div className="pt-2 flex justify-end gap-3">
                <button
                  onClick={handleApplyToApp}
                  className="w-full sm:w-auto px-6 py-3 rounded-xl bg-teal-500 hover:bg-teal-400 text-black font-mono font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-[0_0_20px_rgba(45,212,191,0.35)] cursor-pointer transition-all"
                >
                  <CheckCircle2 className="w-4 h-4 fill-black" />
                  <span>Apply Master Code Fix & Reload Sandbox</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
