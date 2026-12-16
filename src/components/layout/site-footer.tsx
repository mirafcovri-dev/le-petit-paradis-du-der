import Link from "next/link";
import { NAV, SITE } from "@/config/site";
import { getSettings } from "@/services/settings";

const LEGAL = [
  { href: "/mentions-legales", label: "Mentions légales" },
  { href: "/confidentialite", label: "Confidentialité et cookies" },
  { href: "/conditions", label: "Conditions de location" },
  { href: "/admin", label: "Espace propriétaires" },
];

export async function SiteFooter() {
  const { contactEmail, contactPhone } = await getSettings();
  return (
    <footer className="no-print bg-forest-deep text-white/85">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <p className="font-serif text-2xl text-white">{SITE.name}</p>
          <p className="mt-3 max-w-sm leading-relaxed">
            Mobil-home IRM, PRL de la Forêt
            <br />
            Presqu&apos;île de Larzicourt, Lac du Der ({SITE.department})
          </p>
          <div className="mt-5 flex flex-col items-start gap-1">
            {contactPhone && <a href={`tel:${contactPhone.replace(/[^\d+]/g, "")}`} className="py-1 underline underline-offset-4">{contactPhone}</a>}
            {contactEmail && <a href={`mailto:${contactEmail}`} className="py-1 break-all underline underline-offset-4">{contactEmail}</a>}
            {!contactPhone && !contactEmail && <Link href="/#contact" className="py-1 underline underline-offset-4">Nous écrire</Link>}
          </div>
        </div>
        {[
          { title: "Le site", links: NAV },
          { title: "Informations", links: LEGAL },
        ].map((group) => (
          <nav key={group.title} aria-label={group.title}>
            <p className="font-semibold text-white">{group.title}</p>
            <ul className="mt-3">
              {group.links.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="inline-block py-1.5 underline-offset-4 hover:underline">{link.label}</Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
    </footer>
  );
}
