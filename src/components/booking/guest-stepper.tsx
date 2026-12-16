"use client";

import { Minus, Plus } from "lucide-react";
import { useId } from "react";

interface StepperProps {
  label: string;
  hint?: string;
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
}

function Stepper({ label, hint, value, min, max, onChange }: StepperProps) {
  const id = useId();
  const button = "grid size-11 place-items-center rounded-lg bg-paper border-[1.5px] border-sand-deep text-forest transition-colors enabled:hover:bg-forest-soft disabled:opacity-35";
  return (
    <div role="group" aria-labelledby={id} className="flex items-center justify-between gap-3">
      <p id={id} className="leading-tight font-semibold">
        {label}
        {hint && <span className="block text-sm font-normal text-muted">{hint}</span>}
      </p>
      <div className="flex items-center">
        <button type="button" className={button} disabled={value <= min} onClick={() => onChange(value - 1)} aria-label={`Retirer : ${label.toLowerCase()}`}>
          <Minus aria-hidden className="size-4" />
        </button>
        <output aria-live="polite" className="w-9 text-center text-lg font-semibold tabular-nums">{value}</output>
        <button type="button" className={button} disabled={value >= max} onClick={() => onChange(value + 1)} aria-label={`Ajouter : ${label.toLowerCase()}`}>
          <Plus aria-hidden className="size-4" />
        </button>
      </div>
    </div>
  );
}

export interface Guests {
  adults: number;
  children: number;
}

export function GuestPicker({ value, onChange, maxGuests, className = "space-y-4" }: { value: Guests; onChange: (v: Guests) => void; maxGuests: number; className?: string }) {
  const { adults, children } = value;
  return (
    <div className={className}>
      <Stepper label="Adultes" value={adults} min={1} max={maxGuests - children} onChange={(n) => onChange({ adults: n, children })} />
      <Stepper label="Enfants" hint="moins de 18 ans" value={children} min={0} max={maxGuests - adults} onChange={(n) => onChange({ adults, children: n })} />
    </div>
  );
}
