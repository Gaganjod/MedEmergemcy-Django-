"use client";

import Link from "next/link";
import { Heart, Phone, Mail, MapPin, FileText, ShieldCheck, ArrowUpRight } from "lucide-react";

const footerLinks = {
  patient: [
    { name: "Emergency SOS", href: "/emergency" },
    { name: "Hospitals & Bed Booking", href: "/dashboard/hospitals" },
    { name: "Blood Bank & Donors", href: "/dashboard/blood-bank" },
    { name: "Symptom Checker", href: "/dashboard/symptoms" },
  ],
  portals: [
    { name: "Patient Portal Login", href: "/login" },
    { name: "Medical Staff Login", href: "/staff/login" },
    { name: "Create Patient Account", href: "/register" },
    { name: "About Platform", href: "/about" },
  ],
};

export function Footer() {
  return (
    <footer className="border-t border-border/70 bg-card/30">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-10 pb-12">
          <div className="lg:col-span-2 space-y-5">
            <Link href="/" className="inline-flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-red-600 to-rose-600 flex items-center justify-center">
                <Heart className="w-4 h-4 text-white" fill="currentColor" />
              </div>
              <span className="text-lg font-bold tracking-tight">
                Med<span className="text-red-500">Emergency</span>
              </span>
            </Link>

            <p className="text-sm text-muted-foreground max-w-md leading-relaxed">
              Real-time emergency dispatch and clinical care coordination connecting patients,
              ambulances, blood banks, and medical staff command centers.
            </p>

            <div className="space-y-2 text-xs text-muted-foreground">
              <a
                href="tel:108"
                className="flex items-center gap-2.5 hover:text-red-400 transition-colors"
              >
                <Phone className="w-3.5 h-3.5 text-red-400 shrink-0" />
                <span>National Ambulance Helpline (India): 108</span>
              </a>
              <a
                href="mailto:help@medemergency.com"
                className="flex items-center gap-2.5 hover:text-foreground transition-colors"
              >
                <Mail className="w-3.5 h-3.5 shrink-0" />
                <span>help@medemergency.com</span>
              </a>
              <div className="flex items-center gap-2.5">
                <MapPin className="w-3.5 h-3.5 shrink-0" />
                <span>Jalandhar &amp; Phagwara Care Network, Punjab</span>
              </div>
            </div>
          </div>

          <div>
            <h4 className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground mb-4">
              Care Services
            </h4>
            <ul className="space-y-2.5">
              {footerLinks.patient.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="text-sm text-muted-foreground hover:text-foreground transition-colors"
                  >
                    {link.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground mb-4">
              Access &amp; Docs
            </h4>
            <ul className="space-y-2.5">
              {footerLinks.portals.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="text-sm text-muted-foreground hover:text-foreground transition-colors"
                  >
                    {link.name}
                  </Link>
                </li>
              ))}
              <li>
                <a
                  href="/MedEmergency_Presentation.pdf"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
                >
                  <FileText className="w-3.5 h-3.5" />
                  Project Overview Deck
                  <ArrowUpRight className="w-3 h-3" />
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-8 border-t border-border/70 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-muted-foreground">
          <p>© {new Date().getFullYear()} MedEmergency Portal. Patient &amp; Hospital Command Platform.</p>
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
            Role-isolated JWT + Session RBAC Architecture
          </span>
        </div>
      </div>
    </footer>
  );
}
