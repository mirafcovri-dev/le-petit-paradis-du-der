import type { Metadata } from "next";
import type { ReactNode } from "react";
import { AdminNav } from "@/components/admin/admin-nav";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { title: { default: "Espace propriétaires", template: "%s | Espace propriétaires" }, robots: { index: false, follow: false } };

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const user = await requireAdmin();
  const pending = await prisma.booking.count({ where: { status: "PENDING" } });
  return (
    <div className="lg:flex">
      <AdminNav userName={user.name} pending={pending} />
      <main className="mx-auto w-full max-w-6xl px-4 pt-6 pb-28 sm:px-6 lg:px-10 lg:py-10">{children}</main>
    </div>
  );
}
