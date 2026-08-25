import React, { useRef, useState, useEffect } from 'react';
import { Fingerprint, Upload, Trash2, CheckCircle2, Image as ImageIcon } from 'lucide-react';

interface ThumbImpressionCaptureProps {
  initialThumb?: string;
  onSave: (thumbDataUrl: string) => void;
  readOnly?: boolean;
}

export const ThumbImpressionCapture: React.FC<ThumbImpressionCaptureProps> = ({
  initialThumb,
  onSave,
  readOnly = false,
}) => {
  const [activeTab, setActiveTab] = useState<'pad' | 'upload'>(initialThumb?.startsWith('data:image') ? 'upload' : 'pad');
  const [thumbData, setThumbData] = useState<string>(initialThumb || '');
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [hasDrawn, setHasDrawn] = useState(Boolean(initialThumb));

  useEffect(() => {
    if (activeTab === 'pad') {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const rect = canvas.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      canvas.width = rect.width * dpr;
      canvas.height = rect.height * dpr;
      ctx.scale(dpr, dpr);

      ctx.strokeStyle = '#1E3A8A'; // Blue-900 (ink blue)
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      if (thumbData && !thumbData.startsWith('data:image/svg+xml')) {
        const img = new Image();
        img.onload = () => {
          ctx.drawImage(img, 0, 0, rect.width, rect.height);
        };
        img.src = thumbData;
      }
    }
  }, [activeTab, thumbData]);

  const getCoordinates = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();

    if ('touches' in e) {
      const touch = e.touches[0];
      return {
        x: touch.clientX - rect.left,
        y: touch.clientY - rect.top,
      };
    } else {
      return {
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
      };
    }
  };

  const startDrawing = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (readOnly) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const { x, y } = getCoordinates(e);
    ctx.beginPath();
    ctx.moveTo(x, y);
    setIsDrawing(true);
  };

  const draw = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (!isDrawing || readOnly) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const { x, y } = getCoordinates(e);
    ctx.lineTo(x, y);
    ctx.stroke();
    setHasDrawn(true);
  };

  const stopDrawing = () => {
    if (!isDrawing || readOnly) return;
    setIsDrawing(false);
    const canvas = canvasRef.current;
    if (canvas) {
      const dataUrl = canvas.toDataURL('image/png');
      setThumbData(dataUrl);
      onSave(dataUrl);
    }
  };

  const clearPad = () => {
    if (readOnly) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    ctx.clearRect(0, 0, rect.width, rect.height);
    setHasDrawn(false);
    setThumbData('');
    onSave('');
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      alert('Please upload an image file (PNG, JPG, JPEG).');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      alert('Image file size must be less than 5MB.');
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const result = event.target?.result as string;
      setThumbData(result);
      setHasDrawn(true);
      onSave(result);
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Fingerprint className="w-4 h-4 text-blue-600" />
          <span className="text-xs font-semibold text-slate-800">
            {readOnly ? 'Recorded Thumb Impression' : 'Provide Right / Left Thumb Impression'}
          </span>
        </div>

        {!readOnly && (
          <div className="flex items-center gap-1.5 bg-slate-100 p-0.5 rounded-md border border-slate-200 text-[11px]">
            <button
              type="button"
              onClick={() => setActiveTab('pad')}
              className={`px-2 py-0.5 rounded font-medium transition-colors ${
                activeTab === 'pad' ? 'bg-white shadow-xs text-blue-600 font-semibold' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Draw / Impression Pad
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('upload')}
              className={`px-2 py-0.5 rounded font-medium transition-colors ${
                activeTab === 'upload' ? 'bg-white shadow-xs text-blue-600 font-semibold' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Upload Photo
            </button>
          </div>
        )}
      </div>

      {readOnly ? (
        <div className="p-4 border border-slate-200 rounded-lg bg-slate-50 flex items-center justify-center min-h-[160px]">
          {thumbData ? (
            <img
              src={thumbData}
              alt="Thumb Impression"
              className="max-h-36 max-w-xs object-contain border border-slate-200 rounded bg-white p-2 shadow-xs"
            />
          ) : (
            <span className="text-xs text-slate-400 italic">No thumb impression recorded.</span>
          )}
        </div>
      ) : activeTab === 'pad' ? (
        <div className="relative border-2 border-dashed border-slate-300 hover:border-blue-400 rounded-lg bg-slate-50 overflow-hidden transition-colors">
          <canvas
            ref={canvasRef}
            onMouseDown={startDrawing}
            onMouseMove={draw}
            onMouseUp={stopDrawing}
            onMouseLeave={stopDrawing}
            onTouchStart={startDrawing}
            onTouchMove={draw}
            onTouchEnd={stopDrawing}
            className="w-full h-44 block cursor-crosshair touch-none bg-blue-50/10"
          />

          <div className="absolute top-2 right-2 flex items-center gap-1">
            {hasDrawn && (
              <button
                type="button"
                onClick={clearPad}
                className="p-1 text-rose-600 bg-white/90 hover:bg-rose-50 rounded border border-rose-200 shadow-xs text-[10px] flex items-center gap-1 font-medium px-2"
              >
                <Trash2 className="w-3 h-3" />
                <span>Clear</span>
              </button>
            )}
          </div>

          {!hasDrawn && (
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-slate-400">
              <Fingerprint className="w-8 h-8 mb-1 text-blue-400 opacity-60" />
              <span className="text-xs font-medium text-slate-500">Press thumb impression or draw ridges</span>
              <span className="text-[10px] text-slate-400 mt-0.5">Use stylus, finger, or mouse</span>
            </div>
          )}
        </div>
      ) : (
        <div className="border-2 border-dashed border-slate-300 hover:border-blue-400 rounded-lg p-6 bg-slate-50 text-center transition-colors">
          {thumbData ? (
            <div className="flex flex-col items-center gap-2">
              <img
                src={thumbData}
                alt="Thumb Scan"
                className="h-32 object-contain border border-slate-200 rounded-md bg-white p-2 shadow-xs"
              />
              <div className="flex items-center gap-2">
                <span className="text-xs text-emerald-700 font-medium flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Thumb impression uploaded
                </span>
                <label className="text-[11px] text-blue-600 underline font-semibold cursor-pointer hover:text-blue-800">
                  Replace
                  <input type="file" accept="image/*" onChange={handleFileUpload} className="hidden" />
                </label>
              </div>
            </div>
          ) : (
            <label className="cursor-pointer flex flex-col items-center">
              <Upload className="w-8 h-8 text-blue-600 mb-2 opacity-80" />
              <span className="text-xs font-bold text-slate-800">Click to upload photo of thumb impression</span>
              <span className="text-[11px] text-slate-500 mt-1">Take a clear photo on plain white paper (JPG or PNG, max 5MB)</span>
              <input type="file" accept="image/*" onChange={handleFileUpload} className="hidden" />
            </label>
          )}
        </div>
      )}

      <p className="text-[11px] text-slate-500">
        Thumb impression is required as statutory biometric verification for PostEx field & operational onboarding records.
      </p>
    </div>
  );
};
