import { useEffect, useRef, useState, type ChangeEvent } from "react";
import SignaturePad from "signature_pad";
import { Eraser, ImagePlus, Loader2, PenLine, Undo2, Upload, X } from "lucide-react";
import { useObjectUrl } from "@/hooks/useObjectUrl";
import { FIELD_ERROR, LABEL } from "@/components/staff/styles";
import { drawnSignatureFile, removeSignatureBackground } from "./signatureImage";

type Mode = "draw" | "upload";

/** Larger than the saved limit: uploads are shrunk and cleaned before saving. */
const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;
const INK = "#1d2b6b";

/** Grey-and-white squares behind previews, so the transparent background is visible. */
const CHECKERBOARD =
  "bg-[length:16px_16px] bg-[linear-gradient(45deg,#f3f4f6_25%,transparent_25%),linear-gradient(-45deg,#f3f4f6_25%,transparent_25%),linear-gradient(45deg,transparent_75%,#f3f4f6_75%),linear-gradient(-45deg,transparent_75%,#f3f4f6_75%)] bg-[position:0_0,0_8px,8px_-8px,-8px_0]";

interface Props {
  id: string;
  label: string;
  /** The new signature to save, or null to keep the saved one. */
  file: File | null;
  savedUrl: string | undefined;
  error?: string;
  onChange: (file: File | null) => void;
  onError: (message: string) => void;
}

/** Draw pad: exports a cropped, transparent PNG after every stroke. */
const DrawPad = ({ label, onChange }: { label: string; onChange: (file: File | null) => void }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const padRef = useRef<SignaturePad | null>(null);
  const [empty, setEmpty] = useState(true);
  // Kept in a ref so the pad's listener always calls the latest handler.
  const onChangeRef = useRef(onChange);
  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const pad = new SignaturePad(canvas, {
      penColor: INK,
      backgroundColor: "rgba(0,0,0,0)",
      minWidth: 0.8,
      maxWidth: 2.6,
    });
    padRef.current = pad;

    const exportDrawing = async () => {
      setEmpty(pad.isEmpty());
      onChangeRef.current(pad.isEmpty() ? null : await drawnSignatureFile(canvas));
    };
    pad.addEventListener("endStroke", () => void exportDrawing());

    // Match the canvas to its on-screen size (sharp on high-density screens), keeping the drawing.
    const resize = () => {
      const ratio = Math.max(window.devicePixelRatio || 1, 1);
      const data = pad.toData();
      canvas.width = canvas.offsetWidth * ratio;
      canvas.height = canvas.offsetHeight * ratio;
      canvas.getContext("2d")?.scale(ratio, ratio);
      pad.clear();
      pad.fromData(data);
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);

    return () => {
      observer.disconnect();
      pad.off();
      padRef.current = null;
    };
  }, []);

  const clear = () => {
    padRef.current?.clear();
    setEmpty(true);
    onChange(null);
  };

  const undo = async () => {
    const pad = padRef.current;
    const canvas = canvasRef.current;
    if (!pad || !canvas) return;
    const data = pad.toData();
    data.pop();
    pad.fromData(data);
    setEmpty(pad.isEmpty());
    onChange(pad.isEmpty() ? null : await drawnSignatureFile(canvas));
  };

  return (
    <div>
      <div className="relative h-40 overflow-hidden rounded-xl border border-gray-200 bg-white">
        <canvas
          ref={canvasRef}
          className="absolute inset-0 h-full w-full touch-none"
          aria-label={`${label} drawing area. Sign with your mouse, finger or stylus.`}
        />
        <div className="pointer-events-none absolute inset-x-6 bottom-9 border-b border-dashed border-gray-300" />
        {empty && (
          <span className="pointer-events-none absolute inset-0 flex items-center justify-center text-sm text-gray-400">
            Sign here
          </span>
        )}
      </div>
      <div className="mt-2 flex items-center justify-end gap-2">
        <button
          type="button"
          onClick={() => void undo()}
          disabled={empty}
          className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-gray-600 hover:bg-gray-100 disabled:opacity-40"
        >
          <Undo2 className="h-3.5 w-3.5" aria-hidden="true" /> Undo
        </button>
        <button
          type="button"
          onClick={clear}
          disabled={empty}
          className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-gray-600 hover:bg-gray-100 disabled:opacity-40"
        >
          <Eraser className="h-3.5 w-3.5" aria-hidden="true" /> Clear
        </button>
      </div>
    </div>
  );
};

/**
 * One signature, drawn on the page or uploaded. Either way the result is a PNG of the ink alone on a
 * transparent background, so only the signature shows on the certificate.
 */
const SignatureField = ({ id, label, file, savedUrl, error, onChange, onError }: Props) => {
  const [mode, setMode] = useState<Mode>("draw");
  const input = useRef<HTMLInputElement>(null);
  const [original, setOriginal] = useState<File | null>(null);
  const [cleaned, setCleaned] = useState<File | null>(null);
  const [keepOriginal, setKeepOriginal] = useState(false);
  const [processing, setProcessing] = useState(false);
  const preview = useObjectUrl(file);

  const switchMode = (next: Mode) => {
    setMode(next);
    setOriginal(null);
    setCleaned(null);
    setKeepOriginal(false);
    if (input.current) input.current.value = "";
    onChange(null);
  };

  const handleUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const picked = event.target.files?.[0];
    event.target.value = "";
    if (!picked) return;
    if (!picked.type.startsWith("image/")) return onError("Choose an image file (PNG or JPG).");
    if (picked.size > MAX_UPLOAD_BYTES) return onError("The image must be 10 MB or smaller.");
    setProcessing(true);
    try {
      const result = await removeSignatureBackground(picked);
      setOriginal(picked);
      setCleaned(result);
      setKeepOriginal(false);
      onChange(result);
    } catch (problem) {
      onError(problem instanceof Error ? problem.message : "This image could not be processed.");
    } finally {
      setProcessing(false);
    }
  };

  const toggleOriginal = (keep: boolean) => {
    setKeepOriginal(keep);
    onChange(keep ? original : cleaned);
  };

  const clearUpload = () => {
    setOriginal(null);
    setCleaned(null);
    onChange(null);
  };

  return (
    <div>
      <div className="mb-2 flex items-center justify-between gap-3">
        <span className={`${LABEL} mb-0`}>{label}</span>
        <div role="tablist" aria-label={`How to add the ${label.toLowerCase()}`} className="inline-flex rounded-lg bg-gray-100 p-0.5">
          {(
            [
              { value: "draw", text: "Draw", icon: PenLine },
              { value: "upload", text: "Upload", icon: Upload },
            ] as const
          ).map((option) => (
            <button
              key={option.value}
              type="button"
              role="tab"
              aria-selected={mode === option.value}
              onClick={() => mode !== option.value && switchMode(option.value)}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition ${
                mode === option.value ? "bg-white text-gray-900 shadow-sm" : "text-gray-500 hover:text-gray-800"
              }`}
            >
              <option.icon className="h-3.5 w-3.5" aria-hidden="true" />
              {option.text}
            </button>
          ))}
        </div>
      </div>

      {mode === "draw" ? (
        <DrawPad label={label} onChange={onChange} />
      ) : (
        <div>
          <div
            className={`relative flex h-40 items-center justify-center rounded-xl border-2 border-dashed transition ${
              error ? "border-red-300 bg-red-50/40" : "border-gray-200 bg-gray-50/60 hover:border-green-400 hover:bg-green-50/40"
            } ${preview ? CHECKERBOARD : ""}`}
          >
            {processing ? (
              <span className="flex items-center gap-2 text-sm text-gray-600" role="status">
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> Removing the background…
              </span>
            ) : preview ? (
              <img src={preview} alt={`New ${label.toLowerCase()}`} className="max-h-32 max-w-[85%] object-contain" />
            ) : (
              <span className="flex flex-col items-center gap-1.5 text-center text-sm text-gray-500">
                <ImagePlus className="h-6 w-6 text-gray-400" aria-hidden="true" />
                <span className="font-medium text-gray-700">Click to upload</span>
                <span className="text-xs">A photo or scan of the signature on plain paper</span>
              </span>
            )}
            <label htmlFor={id} className="absolute inset-0 cursor-pointer rounded-xl">
              <span className="sr-only">Choose {label.toLowerCase()} image</span>
            </label>
            <input
              id={id}
              ref={input}
              type="file"
              accept="image/*"
              onChange={(event) => void handleUpload(event)}
              aria-invalid={Boolean(error) || undefined}
              className="sr-only"
            />
            {file && (
              <button
                type="button"
                onClick={clearUpload}
                aria-label={`Remove new ${label.toLowerCase()}`}
                className="absolute right-2 top-2 z-10 flex h-7 w-7 items-center justify-center rounded-full bg-white text-gray-500 shadow ring-1 ring-gray-200 hover:text-red-600"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
          {cleaned && original && (
            <label className="mt-2 flex items-center gap-2 text-xs text-gray-600">
              <input
                type="checkbox"
                checked={!keepOriginal}
                onChange={(event) => toggleOriginal(!event.target.checked)}
                className="h-3.5 w-3.5 accent-green-700"
              />
              Remove the background (recommended)
            </label>
          )}
        </div>
      )}

      {error ? (
        <p className={FIELD_ERROR}>{error}</p>
      ) : (
        savedUrl &&
        !file && (
          <div className="mt-3 flex items-center gap-3 rounded-lg bg-gray-50 p-2">
            <span className={`flex h-12 w-24 shrink-0 items-center justify-center rounded-md bg-white ring-1 ring-gray-200 ${CHECKERBOARD}`}>
              <img src={savedUrl} alt={`Saved ${label.toLowerCase()}`} className="max-h-10 max-w-[90%] object-contain" />
            </span>
            <p className="text-xs text-gray-500">Saved signature. Draw or upload a new one to replace it.</p>
          </div>
        )
      )}
    </div>
  );
};

export default SignatureField;
