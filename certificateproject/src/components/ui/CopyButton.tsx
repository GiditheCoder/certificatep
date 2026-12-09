import { useEffect, useState } from "react";
import { toast } from "react-toastify";
import { Check, Copy } from "lucide-react";

/** Copies text, falling back to a hidden textarea where the Clipboard API is unavailable (older or non-HTTPS browsers). */
const copyText = async (text: string) => {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text);
    return;
  }
  const area = document.createElement("textarea");
  area.value = text;
  area.setAttribute("readonly", "");
  area.style.position = "fixed";
  area.style.opacity = "0";
  document.body.appendChild(area);
  area.select();
  const ok = document.execCommand("copy");
  area.remove();
  if (!ok) throw new Error("Copy failed");
};

interface CopyButtonProps {
  value: string;
  /** What is being copied, e.g. "Account number": used in the toast and the button label. */
  label: string;
  className?: string;
}

/** Icon-only copy button; confirms with a toast and a brief tick. */
const CopyButton = ({ value, label, className = "" }: CopyButtonProps) => {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return undefined;
    const timer = window.setTimeout(() => setCopied(false), 2000);
    return () => window.clearTimeout(timer);
  }, [copied]);

  const handleCopy = async () => {
    try {
      await copyText(value);
      setCopied(true);
      toast.success(`${label} copied`, { toastId: `copied-${label}`, autoClose: 2000 });
    } catch {
      toast.error(`Couldn't copy the ${label.toLowerCase()}. Please copy it manually.`);
    }
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      aria-label={copied ? `${label} copied` : `Copy ${label.toLowerCase()}`}
      title={copied ? "Copied" : `Copy ${label.toLowerCase()}`}
      className={`inline-flex h-9 w-9 items-center justify-center rounded-lg text-green-800 transition-colors hover:bg-green-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-green-600 ${className}`}
    >
      {copied ? <Check className="h-5 w-5" aria-hidden="true" /> : <Copy className="h-5 w-5" aria-hidden="true" />}
    </button>
  );
};

export default CopyButton;
