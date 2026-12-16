"use client";

import { useOptimistic, useState, useTransition } from "react";
import { setTaskDone } from "@/app/admin/actions/logistics";

interface Task {
  id: string;
  label: string;
  done: boolean;
}

export function TaskList({ tasks }: { tasks: Task[] }) {
  const [view, change] = useOptimistic(tasks, (list, next: { id: string; done: boolean }) => list.map((t) => (t.id === next.id ? { ...t, done: next.done } : t)));
  const [, start] = useTransition();
  const [error, setError] = useState("");
  const toggle = (id: string, done: boolean) =>
    start(async () => {
      change({ id, done });
      const result = await setTaskDone(id, done);
      setError(result?.ok === false ? result.message : "");
    });
  return (
    <fieldset>
      <legend className="mb-1 font-semibold">Ménage, {view.filter((t) => t.done).length} sur {view.length}</legend>
      {view.map((t) => (
        <label key={t.id} className="flex min-h-12 items-center gap-3 border-b border-sand-deep/60 last:border-0">
          <input type="checkbox" checked={t.done} onChange={(e) => toggle(t.id, e.target.checked)} className="size-6 shrink-0 accent-forest" />
          <span className={t.done ? "text-muted line-through" : ""}>{t.label}</span>
        </label>
      ))}
      <p role="alert" className="mt-2 text-danger empty:hidden">{error}</p>
    </fieldset>
  );
}
