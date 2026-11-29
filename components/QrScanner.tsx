"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { Html5Qrcode, Html5QrcodeSupportedFormats } from "html5-qrcode";
import {
  Camera,
  CameraOff,
  RefreshCw,
  AlertCircle,
  SwitchCamera,
  Zap,
  ZapOff,
  Sparkles,
} from "lucide-react";

interface QrScannerProps {
  onScan: (decodedText: string) => void;
  disabled?: boolean;
}

export default function QrScanner({ onScan, disabled = false }: QrScannerProps) {
  const [isScanning, setIsScanning] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [cameras, setCameras] = useState<{ id: string; label: string }[]>([]);
  const [currentCameraIndex, setCurrentCameraIndex] = useState(0);
  const [torchOn, setTorchOn] = useState(false);
  const [hasTorch, setHasTorch] = useState(false);

  const scannerRef = useRef<Html5Qrcode | null>(null);
  const lastScannedRef = useRef<{ code: string; time: number } | null>(null);
  const containerId = "html5-qr-reader";

  const handleScanSuccess = useCallback(
    (decodedText: string) => {
      if (disabled) return;

      const now = Date.now();
      // Debounce repeated scans of the same code within 2.5 seconds
      if (
        lastScannedRef.current &&
        lastScannedRef.current.code === decodedText &&
        now - lastScannedRef.current.time < 2500
      ) {
        return;
      }

      lastScannedRef.current = { code: decodedText, time: now };

      // Haptic vibration feedback on mobile
      if (typeof window !== "undefined" && "vibrate" in navigator) {
        try {
          navigator.vibrate([50, 30, 50]);
        } catch {
          // Vibration not supported or blocked
        }
      }

      onScan(decodedText);
    },
    [disabled, onScan]
  );

  const startScannerWithCamera = async (cameraIdOrConfig: string | { facingMode: string }) => {
    setCameraError(null);
    try {
      if (scannerRef.current) {
        try {
          await scannerRef.current.stop();
        } catch {
          // Ignore
        }
      }

      const scanner = new Html5Qrcode(containerId, {
        formatsToSupport: [Html5QrcodeSupportedFormats.QR_CODE],
        verbose: false,
      });
      scannerRef.current = scanner;

      await scanner.start(
        cameraIdOrConfig,
        {
          fps: 15,
          // Let scanner read whole frame for maximum sensitivity; our HUD guides the user
          aspectRatio: 1.0,
        },
        (decodedText) => {
          handleScanSuccess(decodedText);
        },
        () => {
          // Frame scan error - ignore normal scanning misses
        }
      );

      setIsScanning(true);

      // Check for torch capability
      try {
        const capabilities = scanner.getRunningTrackCapabilities();
        if (capabilities && "torch" in capabilities) {
          setHasTorch(true);
        }
      } catch {
        setHasTorch(false);
      }
    } catch (err: unknown) {
      console.error("Camera startup failed:", err);
      setIsScanning(false);
      const message =
        err instanceof Error
          ? err.message
          : "Camera access was denied or not found on this device.";
      setCameraError(message);
    }
  };

  const initCamera = async () => {
    try {
      const devices = await Html5Qrcode.getCameras();
      if (devices && devices.length > 0) {
        setCameras(devices);
        // Prefer rear / back camera if available
        const backCameraIndex = devices.findIndex((d) =>
          /back|rear|environment/i.test(d.label)
        );
        const indexToUse = backCameraIndex >= 0 ? backCameraIndex : 0;
        setCurrentCameraIndex(indexToUse);
        await startScannerWithCamera(devices[indexToUse].id);
      } else {
        await startScannerWithCamera({ facingMode: "environment" });
      }
    } catch {
      // Fallback to generic facingMode
      await startScannerWithCamera({ facingMode: "environment" });
    }
  };

  const toggleCamera = async () => {
    if (cameras.length <= 1) {
      // Toggle between facing modes
      const nextMode = currentCameraIndex === 0 ? "user" : "environment";
      setCurrentCameraIndex(currentCameraIndex === 0 ? 1 : 0);
      await startScannerWithCamera({ facingMode: nextMode });
      return;
    }

    const nextIndex = (currentCameraIndex + 1) % cameras.length;
    setCurrentCameraIndex(nextIndex);
    await startScannerWithCamera(cameras[nextIndex].id);
  };

  const toggleTorch = async () => {
    if (!scannerRef.current || !hasTorch) return;
    try {
      const newTorchState = !torchOn;
      await scannerRef.current.applyVideoConstraints({
        // @ts-expect-error torch is valid in modern mobile browser WebRTC constraints
        advanced: [{ torch: newTorchState }],
      });
      setTorchOn(newTorchState);
    } catch (err) {
      console.error("Torch toggle failed:", err);
    }
  };

  const stopScanner = async () => {
    if (scannerRef.current && isScanning) {
      try {
        await scannerRef.current.stop();
        scannerRef.current.clear();
      } catch (err) {
        console.error("Error stopping scanner:", err);
      } finally {
        setIsScanning(false);
      }
    }
  };

  useEffect(() => {
    initCamera();

    return () => {
      if (scannerRef.current) {
        try {
          scannerRef.current
            .stop()
            .then(() => scannerRef.current?.clear())
            .catch(() => {});
        } catch {
          // Cleanup
        }
      }
    };
  }, []);

  return (
    <div className="bg-slate-900 rounded-3xl border border-slate-800 overflow-hidden shadow-2xl relative text-white">
      {/* Top Header Controls */}
      <div className="px-5 py-3.5 bg-slate-950/70 backdrop-blur-md border-b border-slate-800/80 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <span className="relative flex h-2.5 w-2.5">
            {isScanning && (
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
            )}
            <span
              className={`relative inline-flex rounded-full h-2.5 w-2.5 ${
                isScanning ? "bg-emerald-500" : "bg-slate-500"
              }`}
            />
          </span>
          <span className="text-xs font-semibold tracking-wide text-slate-200">
            {isScanning ? "Live Scanner Active" : "Scanner Paused"}
          </span>
        </div>

        {/* Action icons */}
        <div className="flex items-center gap-2">
          {hasTorch && isScanning && (
            <button
              onClick={toggleTorch}
              className={`p-2 rounded-xl transition-all cursor-pointer ${
                torchOn
                  ? "bg-amber-500/20 text-amber-300 border border-amber-500/40"
                  : "bg-slate-800/80 text-slate-400 hover:text-white border border-slate-700/60"
              }`}
              title={torchOn ? "Turn Flash Off" : "Turn Flash On"}
            >
              {torchOn ? <Zap className="w-4 h-4" /> : <ZapOff className="w-4 h-4" />}
            </button>
          )}

          {isScanning && (
            <button
              onClick={toggleCamera}
              className="p-2 rounded-xl bg-slate-800/80 hover:bg-slate-700/80 text-slate-300 hover:text-white border border-slate-700/60 transition-all cursor-pointer"
              title="Switch Camera (Front/Rear)"
            >
              <SwitchCamera className="w-4 h-4" />
            </button>
          )}

          {isScanning ? (
            <button
              onClick={stopScanner}
              className="px-3 py-1.5 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-300 hover:text-white text-xs font-medium border border-slate-700/60 transition-all cursor-pointer"
            >
              <CameraOff className="w-3.5 h-3.5 inline mr-1" />
              <span>Pause</span>
            </button>
          ) : (
            <button
              onClick={() => startScannerWithCamera({ facingMode: "environment" })}
              className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold shadow-md shadow-indigo-600/30 transition-all cursor-pointer"
            >
              <Camera className="w-3.5 h-3.5 inline mr-1" />
              <span>Resume</span>
            </button>
          )}
        </div>
      </div>

      {/* Camera Viewport */}
      <div className="relative bg-black flex flex-col items-center justify-center min-h-[380px] sm:min-h-[440px] overflow-hidden select-none">
        {cameraError && (
          <div className="absolute inset-0 z-30 p-6 flex flex-col items-center justify-center bg-slate-950/90 text-center">
            <div className="w-12 h-12 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-400 flex items-center justify-center mb-3">
              <AlertCircle className="w-6 h-6" />
            </div>
            <h4 className="font-bold text-sm text-white mb-1">Camera Access Required</h4>
            <p className="text-xs text-slate-400 max-w-xs mb-4">{cameraError}</p>
            <button
              onClick={() => startScannerWithCamera({ facingMode: "environment" })}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Retry Permission</span>
            </button>
          </div>
        )}

        {/* Video Target Element */}
        <div id={containerId} className="w-full h-full min-h-[380px] sm:min-h-[440px]" />

        {/* Professional Custom HUD Overlay */}
        {isScanning && (
          <div className="pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-center">
            {/* Viewfinder Target Frame */}
            <div className="w-64 h-64 sm:w-72 sm:h-72 relative rounded-3xl">
              {/* Corner Brackets */}
              <div className="absolute -top-1 -left-1 w-9 h-9 border-t-4 border-l-4 border-indigo-400 rounded-tl-2xl shadow-[0_0_12px_rgba(99,102,241,0.6)]" />
              <div className="absolute -top-1 -right-1 w-9 h-9 border-t-4 border-r-4 border-indigo-400 rounded-tr-2xl shadow-[0_0_12px_rgba(99,102,241,0.6)]" />
              <div className="absolute -bottom-1 -left-1 w-9 h-9 border-b-4 border-l-4 border-indigo-400 rounded-bl-2xl shadow-[0_0_12px_rgba(99,102,241,0.6)]" />
              <div className="absolute -bottom-1 -right-1 w-9 h-9 border-b-4 border-r-4 border-indigo-400 rounded-br-2xl shadow-[0_0_12px_rgba(99,102,241,0.6)]" />

              {/* Center Crosshair */}
              <div className="absolute inset-0 flex items-center justify-center opacity-30">
                <div className="w-6 h-0.5 bg-indigo-300" />
                <div className="h-6 w-0.5 bg-indigo-300 absolute" />
              </div>

              {/* Animated Glowing Laser Beam */}
              <div className="absolute left-2 right-2 h-0.5 bg-gradient-to-r from-transparent via-indigo-400 to-transparent shadow-[0_0_15px_#818cf8,0_0_8px_#6366f1] animate-laser" />
            </div>

            {/* Instruction pill */}
            <div className="mt-6 px-4 py-1.5 rounded-full bg-slate-950/80 backdrop-blur-md border border-slate-700/60 text-slate-300 text-xs font-medium tracking-wide flex items-center gap-1.5 shadow-lg">
              <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
              <span>Align member QR code inside the frame</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
