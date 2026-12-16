import type { ComponentProps, ReactNode } from "react";
import type { BookingStatus } from "@/generated/prisma/enums";
import { STATUS } from "@/lib/labels";

export function PageTitle({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
      <h1 className="font-serif text-3xl text-forest-deep">{title}</h1>
      {children}
    </div>
  );
}

export function Panel({ title, intro, children, id }: { title?: string; intro?: ReactNode; children: ReactNode; id?: string }) {
  return (
    <section id={id} className="card p-5 sm:p-6">
      {title && <h2 className="font-serif text-xl text-forest-deep">{title}</h2>}
      {intro && <p className="mt-1.5 max-w-2xl text-muted">{intro}</p>}
      <div className={title || intro ? "mt-5" : ""}>{children}</div>
    </section>
  );
}

export function Field({ label, hint, name, className = "", ...input }: { label: string; hint?: string; name: string } & ComponentProps<"input">) {
  return (
    <label className={`block ${className}`}>
      <span className="label">{label}</span>
      <input name={name} {...input} className="field" />
      {hint && <span className="mt-1.5 block text-sm text-muted">{hint}</span>}
    </label>
  );
}

export function TextArea({ label, hint, name, className = "", ...area }: { label: string; hint?: string; name: string } & ComponentProps<"textarea">) {
  return (
    <label className={`block ${className}`}>
      <span className="label">{label}</span>
      <textarea name={name} rows={3} {...area} className="field" />
      {hint && <span className="mt-1.5 block text-sm text-muted">{hint}</span>}
    </label>
  );
}

export function Check({ label, name, defaultChecked }: { label: string; name: string; defaultChecked?: boolean }) {
  return (
    <label className="flex min-h-11 items-center gap-3">
      <input type="checkbox" name={name} defaultChecked={defaultChecked} className="size-5 accent-forest" />
      {label}
    </label>
  );
}

export const StatusBadge = ({ status }: { status: BookingStatus }) => (
  <span className={`rounded-full px-3 py-1 text-sm font-semibold whitespace-nowrap ${STATUS[status].className}`}>{STATUS[status].label}</span>
);

export const DemoBadge = () => <span className="rounded-full bg-amber-soft px-3 py-1 text-sm font-semibold whitespace-nowrap text-amber-ink">Démonstration</span>;

export const Notice = ({ tone = "info", children }: { tone?: "info" | "warning" | "danger"; children: ReactNode }) => (
  <div className={`rounded-xl px-4 py-3.5 ${{ info: "bg-lake-soft", warning: "bg-amber-soft text-amber-ink", danger: "bg-danger-soft text-danger" }[tone]}`}>{children}</div>
);
