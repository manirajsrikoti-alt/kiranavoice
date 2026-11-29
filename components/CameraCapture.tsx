"use client";

import { useEffect, useRef, useState } from "react";
import { Camera, RefreshCw, X } from "lucide-react";

interface CameraCaptureProps {
  onCapture: (file: File) => void;
}

export function CameraCapture({ onCapture }: CameraCaptureProps) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  function stopStream() {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
  }

  useEffect(() => {
    return () => {
      stopStream();
    };
  }, []);

  async function startCamera() {
    setError("");
    setPreviewUrl(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: "environment" } },
      });
      streamRef.current = stream;
      setOpen(true);
      requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
      });
    } catch {
      setError("Camera access denied or unavailable. Use file upload instead.");
    }
  }

  function takePhoto() {
    const video = videoRef.current;
    if (!video) return;
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth || 1280;
    canvas.height = video.videoHeight || 720;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        const file = new File([blob], `bill-${Date.now()}.jpg`, {
          type: "image/jpeg",
        });
        const url = URL.createObjectURL(blob);
        setPreviewUrl(url);
        stopStream();
        setOpen(false);
        onCapture(file);
      },
      "image/jpeg",
      0.9
    );
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={open ? () => { stopStream(); setOpen(false); } : startCamera}
          className="px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
        >
          {open ? <X className="w-3.5 h-3.5" /> : <Camera className="w-3.5 h-3.5" />}
          {open ? "Close Camera" : "Take Photo (Camera)"}
        </button>

        {previewUrl && !open && (
          <button
            type="button"
            onClick={startCamera}
            className="px-2.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold flex items-center gap-1 cursor-pointer"
          >
            <RefreshCw className="w-3 h-3" />
            Retake
          </button>
        )}
      </div>

      {error && <p className="text-xs text-rose-600">{error}</p>}

      {open && (
        <div className="rounded-2xl overflow-hidden border border-slate-300 bg-black relative">
          <video
            ref={videoRef}
            playsInline
            muted
            autoPlay
            className="w-full max-h-60 object-cover"
          />
          <div className="p-2.5 bg-slate-950/90 flex justify-center">
            <button
              type="button"
              onClick={takePhoto}
              className="px-5 py-2 rounded-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-extrabold flex items-center gap-1.5 shadow-lg cursor-pointer"
            >
              <Camera className="w-4 h-4" />
              Capture Bill Photo
            </button>
          </div>
        </div>
      )}

      {previewUrl && !open && (
        <div className="rounded-xl overflow-hidden border border-emerald-300 bg-emerald-50 p-1.5 inline-flex items-center gap-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={previewUrl}
            alt="Captured bill preview"
            className="w-16 h-12 object-cover rounded-lg"
          />
          <span className="text-xs font-semibold text-emerald-800 pr-2">
            Photo captured — ready to scan!
          </span>
        </div>
      )}
    </div>
  );
}
