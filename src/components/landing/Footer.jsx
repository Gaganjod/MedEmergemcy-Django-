"use client";

import Link from "next/link";
import { Heart, Phone, Mail, MapPin, FileText, ShieldCheck, ArrowUpRight } from "lucide-react";

const footerLinks = {
  patient: [
    { name: "Emergency SOS", href: "/emergency" },
    { name: "Hospitals & Bed Booking", href: "/dashboard/hospitals" },
    { name: "Blood Bank & Donors", href: "/dashboard/blood-bank" },
    { name: "AI Symptom Checker", href: "/dashboard/symptoms" },
  ],
  portals: [
    { name: "Patient Portal Login", href: "/login" },
    { name: "Medical Staff Login", href: "/staff/login" },
    { name: "Create Account", href: "/register" },
    { name: "About Platform", href: "/about" },
  ],
};

export function Footer() {
  return (
    <footer className="relative pt-20 pb-10 overflow-hidden border-t border-border/60">
      <div className="absolute inset-0 grid-pattern opacity-30 pointer-events-none" />

      <div className="container mx-auto px-4 relative z-10">
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-10 mb-14">
          <div className="lg:col-span-2">
            <Link href="/" className="flex items-center gap-3 mb-5">
              <div className="w-10 h-10 bg-gradient-to-br from-red-500 to-red-700 rounded-xl flex items-center justify-center">
                <Heart className="w-5 h-5 text-white" fill="currentColor" />
              </div>
              <span className="text-xl font-bold">
                Med<span className="text-red-500">Emergency</span>
              </span>
            </Link>
            <p className="text-muted-foreground mb-6 max-w-md text-sm leading-relaxed">
              Real-time emergency response and hospital coordination platform connecting patients,
              ambulances, blood banks, and medical staff command centers in one reliable system.
            </p>

            <div className="space-y-2.5 text-sm">
              <a
                href="tel:108"
                className="flex items-center gap-3 text-muted-foreground hover:text-red-400 transition-colors"
              >
                <Phone className="w-4 h-4 shrink-0" />
                <span>National Ambulance Helpline (India): 108</span>
              </a>
              <a
                href="mailto:help@medemergency.com"
                className="flex items-center gap-3 text-muted-foreground hover:text-foreground transition-colors"
              >
                <Mail className="w-4 h-4 shrink-0" />
                <span>help@medemergency.com</span>
              </a>
              <div className="flex items-center gap-3 text-muted-foreground">
                <MapPin className="w-4 h-4 shrink-0" />
                <span>Jalandhar &amp; Phagwara Care Network, Punjab</span>
              </div>
            </div>
          </div>

          <div>
            <h4 className="font-semibold mb-4 text-sm uppercase tracking-wider text-muted-foreground">
              Care Services
            </h4>
            <ul className="space-y-2.5">
              {footerLinks.patient.map((link) => (
                <li key={link.name}>
                  <Link
                    href={link.href}
                    className="text-muted-foreground hover:text-foreground transition-colors text-sm"
                  >
                    {link.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="font-semibold mb-4 text-sm uppercase tracking-wider text-muted-foreground">
              Access &amp; Docs
            </h4>
            <ul className="space-y-2.5">
              {footerLinks.portals.map((link) => (
                <li key={link.name}>
                  <Link
                    href={link.href}
                    className="text-muted-foreground hover:text-foreground transition-colors text-sm"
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
                  className="inline-flex items-center gap-1.5 text-muted-foreground hover:text-foreground transition-colors text-sm"
                >
                  <FileText className="w-3.5 h-3.5" />
                  Project Overview Deck
                  <ArrowUpRight className="w-3 h-3" />
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-8 border-t border-border/60 flex flex-col md:flex-row items-center justify-between gap-4 text-sm text-muted-foreground">
          <p>© {new Date().getFullYear()} MedEmergency Portal. Patient &amp; Hospital Command Platform.</p>
          <span className="inline-flex items-center gap-1.5 text-xs">
            <ShieldCheck className="w-4 h-4 text-emerald-500" />
            Role-isolated JWT + Session RBAC Architecture
          </span>
        </div>
      </div>
    </footer>
  );
}
