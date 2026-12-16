"use client";

import { Check, Copy } from "lucide-react";
import { useRef, useState } from "react";

export function CopyField({ value, label }: { value: string; label: string }) {
  const input = useRef<HTMLInputElement>(null);
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      // Presse-papiers indisponible hors HTTPS : sélection puis copie classique.
      input.current?.select();
      document.execCommand("copy");
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };
  return (
    <div className="flex flex-col gap-2 sm:flex-row">
      <input ref={input} readOnly value={value} aria-label={label} onFocus={(e) => e.target.select()} className="field font-mono text-sm" />
      <button type="button" onClick={copy} className="btn btn-primary shrink-0">
        {copied ? <Check aria-hidden className="size-4" /> : <Copy aria-hidden className="size-4" />}
        <span aria-live="polite">{copied ? "Copié" : "Copier"}</span>
      </button>
    </div>
  );
}
